import os
from google.cloud import asset_v1


def scan(project_id: str = None) -> list[dict]:
    """Fetch GCP resources using Cloud Asset Inventory API."""
    project_id = project_id or os.getenv("GCP_PROJECT_ID")
    if not project_id:
        raise RuntimeError("GCP_PROJECT_ID not set")

    try:
        client = asset_v1.AssetServiceClient()
        parent = f"projects/{project_id}"

        response = client.list_assets(
            request={
                "parent": parent,
                "asset_types": [
                    "compute.googleapis.com/Instance",
                    "compute.googleapis.com/Disk",
                    "sqladmin.googleapis.com/Instance",
                    "storage.googleapis.com/Bucket",
                ],
                "content_type": asset_v1.ContentType.RESOURCE,
            }
        )

        resources = []
        for asset in response:
            r = asset.resource
            resources.append({
                "id": asset.name,
                "name": asset.name.split("/")[-1],
                "type": asset.asset_type,
                "location": r.location if r else "unknown",
                "sku": None,
                "tags": dict(r.data.get("labels", {})) if r and r.data else {},
                "cloud": "gcp",
                "scope": project_id,
            })

        return resources
    except Exception as e:
        raise RuntimeError(f"GCP scan failed: {e}")
