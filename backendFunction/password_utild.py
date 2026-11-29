import bcrypt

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


