import bcrypt
import re 
import logging

MAX_PASSWORD = 72
WORK_FACT = 12

def hashPassword(planPassword: str) -> str:
    passwordBytes = planPassword.encode("utf-8")
    if len(passwordBytes) > MAX_PASSWORD:
        raise ValueError("Passowrd exceeds the limit.")
    salt = bcrypt.gensalt(rounds=WORK_FACT)
    hashed = bcrypt.hashpw(passwordBytes,salt)
    return hashed.decode("utf-8")

def verifyPassword(plainPassword: str,storedHash: str) -> bool:
    if not plainPassword or not storedHash:
        return False

    passwordBytes = plainPassword.encode("utf-8")
    if len(passwordBytes) > MAX_PASSWORD:
        return False

    return bcrypt.checkpw(passwordBytes, storedHash.encode("utf-8"))

def sanitizeUsername(raw:str) -> str:
    cleaned = re.sub(r"[^a-zA-z0-9_-]","_", (raw or "".strip()))
    return cleaned[:40] or "user"

def resolveUniqueName(container, suggested: str, oauth_key: str) -> str:
    base = sanitizeUsername(suggested)
    canadate = base
    suf = 1

    try:
        while suf > 0:
                existing = list(
                    container.query_items(
                        query="SELECT TOP 1 c.id, c.OAuthProviderKey FROM c WHERE c.User = @user OR c.id = @user",
                        parameters=[{"name": "@user", "value": canadate}],
                        enable_cross_partition_query=True,
                    )
                )
                if not existing:
                    return canadate
                if existing[0].get("OAuthProviderKey") == oauth_key:
                    return canadate
                suf += 1
                canadate = f"{base[:34]}_{suf}"
    except Exception as e:
        logging.ERROR(f'Error: {e}')

