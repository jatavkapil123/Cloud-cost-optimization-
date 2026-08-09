import subprocess
import json


def scan(resource_group: str) -> list[dict]:
    """Fetch all resources in an Azure Resource Group via Azure CLI."""
    try:
        result = subprocess.run(
            ["az", "resource", "list", "--resource-group", resource_group, "-o", "json"],
            capture_output=True, text=True, timeout=60
        )
        if result.returncode != 0:
            raise RuntimeError(result.stderr.strip())
        resources = json.loads(result.stdout)
        return [
            {
                "id": r.get("id"),
                "name": r.get("name"),
                "type": r.get("type"),
                "location": r.get("location"),
                "sku": r.get("sku"),
                "tags": r.get("tags", {}),
                "cloud": "azure",
                "scope": resource_group,
            }
            for r in resources
        ]
    except FileNotFoundError:
        raise RuntimeError("Azure CLI not found. Please install and run 'az login'.")
