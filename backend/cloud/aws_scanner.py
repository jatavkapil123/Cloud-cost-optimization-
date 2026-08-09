import boto3
import os


def scan(region: str = None) -> list[dict]:
    """Fetch key AWS resources using boto3."""
    region = region or os.getenv("AWS_DEFAULT_REGION", "us-east-1")
    resources = []

    try:
        # EC2 instances
        ec2 = boto3.client("ec2", region_name=region)
        reservations = ec2.describe_instances()["Reservations"]
        for r in reservations:
            for i in r["Instances"]:
                resources.append({
                    "id": i["InstanceId"],
                    "name": next((t["Value"] for t in i.get("Tags", []) if t["Key"] == "Name"), i["InstanceId"]),
                    "type": "ec2/instance",
                    "location": region,
                    "sku": i.get("InstanceType"),
                    "state": i["State"]["Name"],
                    "tags": {t["Key"]: t["Value"] for t in i.get("Tags", [])},
                    "cloud": "aws",
                    "scope": region,
                })

        # RDS instances
        rds = boto3.client("rds", region_name=region)
        for db in rds.describe_db_instances()["DBInstances"]:
            resources.append({
                "id": db["DBInstanceIdentifier"],
                "name": db["DBInstanceIdentifier"],
                "type": "rds/instance",
                "location": region,
                "sku": db.get("DBInstanceClass"),
                "state": db.get("DBInstanceStatus"),
                "tags": {},
                "cloud": "aws",
                "scope": region,
            })

        # S3 buckets (global)
        s3 = boto3.client("s3")
        for bucket in s3.list_buckets().get("Buckets", []):
            resources.append({
                "id": bucket["Name"],
                "name": bucket["Name"],
                "type": "s3/bucket",
                "location": "global",
                "sku": None,
                "tags": {},
                "cloud": "aws",
                "scope": region,
            })

        # Unattached EBS volumes
        vols = ec2.describe_volumes(Filters=[{"Name": "status", "Values": ["available"]}])["Volumes"]
        for v in vols:
            resources.append({
                "id": v["VolumeId"],
                "name": v["VolumeId"],
                "type": "ec2/volume-orphaned",
                "location": region,
                "sku": f"{v['VolumeType']} {v['Size']}GiB",
                "tags": {t["Key"]: t["Value"] for t in v.get("Tags", [])},
                "cloud": "aws",
                "scope": region,
            })

    except Exception as e:
        raise RuntimeError(f"AWS scan failed: {e}")

    return resources
