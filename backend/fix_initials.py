import asyncio
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.models import Artist
from pypinyin import pinyin, Style

def get_initial(name):
    if not name:
        return "#"
    first_char = name[0]
    if '\u4e00' <= first_char <= '\u9fa5':
        py = pinyin(first_char, style=Style.FIRST_LETTER)[0][0]
        return py.upper()
    if 'a' <= first_char.lower() <= 'z':
        return first_char.upper()
    return "#"

async def fix_initials():
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(Artist))
        artists = result.scalars().all()
        count = 0
        for artist in artists:
            if not artist.name_initial:
                artist.name_initial = get_initial(artist.name)
                count += 1
        
        await db.commit()
        print(f"Updated {count} artists.")

if __name__ == "__main__":
    asyncio.run(fix_initials())
