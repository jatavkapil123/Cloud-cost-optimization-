import os
import json
from openai import OpenAI

client = OpenAI(
    api_key=os.getenv("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
)
MODEL = "llama-3.3-70b-versatile"

ANALYSIS_PROMPT = """You are a cloud cost optimization expert for Azure, AWS, and GCP.
Given a list of cloud resources, analyze and identify ALL cost issues.

For each issue respond with a JSON array (no markdown, no code fences):
[
  {
    "resource": "resource name",
    "type": "resource type",
    "issue": "clear description of the cost problem",
    "severity": "high|medium|low",
    "savings": "$X/month or unknown",
    "fix": "exact CLI command or config change to fix it",
    "category": "unused|over-provisioned|misconfigured|storage-waste|network-waste"
  }
]

Categories explained:
- unused: resource doing nothing, safe to delete
- over-provisioned: sized too large for actual usage, should downsize
- misconfigured: wrong tier/setting that costs more than needed
- storage-waste: excessive retention, no lifecycle policy, unattached volumes
- network-waste: idle public IPs, unused load balancers, expensive egress"""

OPTIMIZE_PROMPT = """You are a cloud cost optimization expert for Azure, AWS, and GCP.
Given a list of cloud resources, produce a FULL optimization plan.

Respond with a single JSON object (no markdown, no code fences):
{
  "total_estimated_savings": "$X/month",
  "summary": "2-3 sentence overview of the main cost issues found",
  "removable": [
    {
      "resource": "name",
      "type": "type",
      "reason": "why it is safe to remove",
      "monthly_cost": "$X/month or unknown",
      "remove_command": "exact delete/remove CLI command"
    }
  ],
  "resize": [
    {
      "resource": "name",
      "type": "type",
      "current_size": "current SKU/tier",
      "recommended_size": "recommended SKU/tier",
      "reason": "why this size is sufficient",
      "savings": "$X/month",
      "resize_command": "exact CLI command to resize"
    }
  ],
  "optimizations": [
    {
      "resource": "name",
      "type": "type",
      "method": "method name e.g. Enable Auto-Shutdown / Add Lifecycle Policy / Use Reserved Instance",
      "description": "what this optimization does and why it saves money",
      "savings": "$X/month",
      "steps": ["step 1", "step 2", "step 3"]
    }
  ]
}"""


def analyze(resources: list[dict], cloud: str) -> list[dict]:
    """Standard findings analysis."""
    if not resources:
        return []

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": ANALYSIS_PROMPT},
            {"role": "user", "content": f"Cloud: {cloud}\nResources:\n{json.dumps(resources, indent=2)}"},
        ],
    )
    text = _clean(response.choices[0].message.content)
    data = json.loads(text)
    return data if isinstance(data, list) else data.get("findings", [])


def optimize(resources: list[dict], cloud: str) -> dict:
    """Full optimization plan with removable, resize, and optimization recommendations."""
    if not resources:
        return {"total_estimated_savings": "$0/month", "summary": "No resources found.", "removable": [], "resize": [], "optimizations": []}

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": OPTIMIZE_PROMPT},
            {"role": "user", "content": f"Cloud: {cloud}\nResources:\n{json.dumps(resources, indent=2)}"},
        ],
    )
    text = _clean(response.choices[0].message.content)
    return json.loads(text)


def _clean(text: str) -> str:
    """Strip markdown code fences if the model adds them."""
    text = text.strip()
    if text.startswith("```"):
        text = text.split("```")[1]
        if text.startswith("json"):
            text = text[4:]
    return text.strip()
