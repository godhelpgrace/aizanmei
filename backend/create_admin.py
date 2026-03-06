"""
创建初始管理员账户脚本
用法：python create_admin.py
"""
import asyncio
import sys
import os

# 添加 backend 目录到 sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select

from app.core.config import settings
from app.core.security import get_password_hash
from app.models.models import User, UserRole, Base

# 默认管理员信息（可通过环境变量覆盖）
ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin")
ADMIN_EMAIL    = os.getenv("ADMIN_EMAIL",    "admin@aizanmei.com")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "Admin@2024!")


async def create_admin():
    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        # 检查是否已存在
        result = await session.execute(
            select(User).where(User.username == ADMIN_USERNAME)
        )
        existing = result.scalar_one_or_none()

        if existing:
            print(f"✓ 管理员账户已存在：{ADMIN_USERNAME}")
            await engine.dispose()
            return

        admin = User(
            username=ADMIN_USERNAME,
            email=ADMIN_EMAIL,
            hashed_password=get_password_hash(ADMIN_PASSWORD),
            role=UserRole.admin,
            is_active=True,
        )
        session.add(admin)
        await session.commit()
        print(f"✅ 管理员账户创建成功！")
        print(f"   用户名：{ADMIN_USERNAME}")
        print(f"   邮箱：  {ADMIN_EMAIL}")
        print(f"   密码：  {ADMIN_PASSWORD}")
        print(f"   角色：  admin")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(create_admin())
