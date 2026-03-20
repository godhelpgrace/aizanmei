"""认证路由：注册、登录、刷新 Token"""
from fastapi import APIRouter, Depends, HTTPException, Response, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from starlette.concurrency import run_in_threadpool
from app.core.database import get_db
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.core.redis_client import get_redis
from app.models.models import User
from app.schemas.schemas import (
    UserRegister,
    UserLogin,
    TokenResponse,
    UserOut,
    SendCodeRequest,
    ForgotPasswordRequest,
)
from datetime import datetime
import random
import string

router = APIRouter(prefix="/auth", tags=["认证"])


@router.post("/send-code")
async def send_verification_code(payload: SendCodeRequest):
    """发送邮箱验证码（存入 Redis，5分钟有效）"""
    code = "".join(random.choices(string.digits, k=6))
    purpose = (payload.purpose or "login").strip().lower()
    if purpose not in {"login", "register", "reset"}:
        purpose = "login"
    r = await get_redis()
    await r.setex(f"verify_code:{purpose}:{payload.email}", 300, code)
    # TODO: 实际发邮件，此处仅返回（开发模式）
    return {"message": "验证码已发送", "dev_code": code, "purpose": purpose}


@router.post("/register", response_model=TokenResponse)
async def register(data: UserRegister, response: Response, db: AsyncSession = Depends(get_db)):
    r = await get_redis()
    saved_code = await r.get(f"verify_code:register:{data.email}")
    if saved_code and data.code != saved_code:
        raise HTTPException(status_code=400, detail="验证码错误或已过期")
    if not saved_code and data.code:
        raise HTTPException(status_code=400, detail="验证码已过期，请重新发送")

    # 检查邮箱是否已存在
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="邮箱已被注册")

    username_seed = (data.username or data.nickname or data.email.split("@")[0]).strip().lower()
    username_seed = "".join(ch for ch in username_seed if ch.isalnum() or ch in {"_", "-"})
    username_seed = username_seed or f"user{random.randint(1000, 9999)}"
    username = username_seed
    suffix = 1
    while True:
        exists = (
            await db.execute(select(User).where(User.username == username))
        ).scalar_one_or_none()
        if not exists:
            break
        suffix += 1
        username = f"{username_seed}{suffix}"

    user = User(
        username=username,
        email=data.email,
        hashed_password=await run_in_threadpool(get_password_hash, data.password),
        nickname=data.nickname or username,
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)

    access_token = create_access_token({"sub": user.id})
    refresh_token = create_refresh_token({"sub": user.id})

    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        max_age=7 * 24 * 3600,
        samesite="lax",
    )
    return TokenResponse(access_token=access_token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin, response: Response, db: AsyncSession = Depends(get_db)):
    login_type = (data.login_type or "password").strip().lower()
    result = await db.execute(
        select(User).where((User.username == data.username) | (User.email == data.username))
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=401, detail="用户名、邮箱或验证码错误")

    if login_type == "code":
        if "@" not in data.username:
            raise HTTPException(status_code=400, detail="验证码登录仅支持邮箱")
        r = await get_redis()
        saved_code = await r.get(f"verify_code:login:{data.username}")
        if not saved_code or saved_code != data.password:
            raise HTTPException(status_code=401, detail="邮箱或验证码错误")
    else:
        is_valid = await run_in_threadpool(verify_password, data.password, user.hashed_password)
        if not is_valid:
            raise HTTPException(status_code=401, detail="用户名或密码错误")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="账号已被禁用")

    user.last_login = datetime.utcnow()

    access_token = create_access_token({"sub": user.id})
    refresh_token = create_refresh_token({"sub": user.id})

    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        max_age=7 * 24 * 3600,
        samesite="lax",
    )
    return TokenResponse(access_token=access_token, user=UserOut.model_validate(user))


@router.post("/refresh")
async def refresh_token(request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    refresh_token = request.cookies.get("refresh_token")
    if not refresh_token:
        raise HTTPException(status_code=401, detail="未找到 refresh token")

    payload = decode_token(refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="refresh token 无效")

    user_id = payload.get("sub")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="用户不存在或已禁用")

    new_access = create_access_token({"sub": user.id})
    return {"access_token": new_access, "token_type": "bearer"}


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie("refresh_token")
    return {"message": "已退出登录"}


@router.post("/forgot-password")
async def forgot_password(data: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)):
    """通过邮箱验证码重置密码"""
    user = (await db.execute(select(User).where(User.email == data.email))).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="邮箱未注册")

    r = await get_redis()
    saved_code = await r.get(f"verify_code:reset:{data.email}")
    if not saved_code or saved_code != data.code:
        raise HTTPException(status_code=400, detail="验证码错误或已过期")

    user.hashed_password = await run_in_threadpool(get_password_hash, data.new_password)
    await db.commit()
    return {"message": "密码已重置，请重新登录"}
