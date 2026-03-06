import re
from typing import List, Dict

def _condense_lines(text: str) -> str:
    """
    Condense consecutive identical lines into a single line with a count suffix.
    e.g.
    AAA
    AAA
    -> AAA（x2）
    """
    lines = text.split('\n')
    # Filter out empty lines? If user wants to preserve spacing within paragraph, maybe not.
    # But usually lyrics paragraphs are dense.
    lines = [l.strip() for l in lines if l.strip()]
    
    if not lines:
        return ""
    
    result = []
    current_line = lines[0]
    count = 1
    
    for i in range(1, len(lines)):
        line = lines[i]
        
        if line == current_line:
            count += 1
        else:
            if count > 1:
                result.append(f"{current_line}（x{count}）")
            else:
                result.append(current_line)
            current_line = line
            count = 1
            
    if count > 1:
        result.append(f"{current_line}（x{count}）")
    else:
        result.append(current_line)
        
    return "\n".join(result)


def _is_metadata(text: str) -> bool:
    """
    Check if the paragraph is metadata (e.g. author, composer, website)
    """
    lines = text.split('\n')
    non_empty = [l.strip() for l in lines if l.strip()]
    if not non_empty:
        return False
        
    # Keywords that signify metadata lines
    patterns = [
        r"^(?:作?词|作?曲|编曲|演唱|监制|制作|发行|版权|录音|混音|母带|企划|统筹|出品|OP|SP|OC|OA|原唱|翻唱)(?:[:：\s]|$)",
        r"^(?:词[\\/、&]?曲|曲[\\/、&]?词)(?:[:：\s]|$)",  # Fixed: added ? to allow "词曲" without separator
        r"^(?:Website|Url|Link|http|www\.)",
        r"^(?:Lyricist|Composer|Arranger|Singer|Artist|Producer|Copyright)(?:[:：\s]|$)",
        r"(?:www\.|http:|https:|\.com|\.net|\.org)",
        r"^(?:词|曲)(?:[:：]|$)",
    ]
    
    match_count = 0
    for line in non_empty:
        is_meta = False
        for p in patterns:
            if re.search(p, line, re.IGNORECASE):
                is_meta = True
                break
        
        # 补充逻辑：如果一行包含 "词" 和 "曲" 且包含 "：" 或 ":"，也认为是 Metadata
        if not is_meta and ("词" in line or "曲" in line) and (":" in line or "：" in line):
             is_meta = True

        if is_meta:
            match_count += 1
            
    # If ANY line is metadata, consider it a metadata paragraph? 
    # Or maybe if > 50% lines are metadata?
    # User feedback implies "词曲：盛晓玫" is shown as a page.
    # If the paragraph is JUST "词曲：盛晓玫", then match_count should be 1, len should be 1.
    # The issue might be that "词曲：盛晓玫" didn't match the regex.
    # "词曲" is covered by `r"^(?:词[\\/、&]曲|曲[\\/、&]词)(?:[:：\s]|$)"`? 
    # Wait, `词曲` without separator is NOT in the regex above.
    # Let's fix the regex.
    
    return match_count == len(non_empty)


def parse_txt_lyrics(content: str, title: str) -> List[Dict]:
    """
    Parse plain text lyrics into slides for presentation.
    
    Args:
        content (str): The raw text content of the lyrics file.
        title (str): The title of the song.
        
    Returns:
        List[Dict]: A list of slides, each containing 'type' and 'content'.
    """
    if not content:
        return [{"type": "title", "content": title}]

    # Normalize newlines
    content = content.replace('\r\n', '\n')
    
    # Split by empty lines (one or more empty lines)
    # Regex: newline, optional whitespace, newline
    paragraphs = re.split(r'\n\s*\n', content)
    paragraphs = [p.strip() for p in paragraphs if p.strip()]
    
    # Process paragraphs: condense lines and deduplicate adjacent paragraphs
    processed_paragraphs = []
    prev_condensed = None
    
    for p in paragraphs:
        # Filter metadata paragraphs
        if _is_metadata(p):
            continue
            
        condensed = _condense_lines(p)
        if condensed != prev_condensed:
            processed_paragraphs.append(condensed)
            prev_condensed = condensed
    
    slides = []
    # Page 1: Song Name
    slides.append({
        "type": "title",
        "content": title
    })
    
    # Page 2+: Lyrics
    for p in processed_paragraphs:
        slides.append({
            "type": "lyric",
            "content": p
        })
        
    return slides
