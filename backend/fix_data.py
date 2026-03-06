import asyncio
from sqlalchemy import text
from app.core.database import AsyncSessionLocal

async def fix_data():
    async with AsyncSessionLocal() as db:
        print("Updating songs.like_count...")
        await db.execute(text("UPDATE songs SET like_count = 0 WHERE like_count IS NULL"))
        
        print("Updating playlists.play_count and like_count...")
        await db.execute(text("UPDATE playlists SET play_count = 0 WHERE play_count IS NULL"))
        await db.execute(text("UPDATE playlists SET like_count = 0 WHERE like_count IS NULL"))
        
        # Also set status for playlists if null
        print("Updating playlists.status...")
        # If status is null, let's default to 'approved' for old playlists or 'pending'?
        # The user said "create playlist gets stuck", new playlists might be fine if code sets it.
        # But old playlists need a status. Let's set to 'approved' so they don't disappear if we filter by status.
        # Actually, in the code I set filter to `status == 'approved'`.
        await db.execute(text("UPDATE playlists SET status = 'approved' WHERE status IS NULL"))
        
        await db.commit()
        print("Done!")

if __name__ == "__main__":
    asyncio.run(fix_data())
