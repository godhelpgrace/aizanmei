from pypinyin import pinyin, Style

def get_initial(text: str) -> str:
    """获取字符串首字母（大写），非字母返回 #"""
    if not text:
        return '#'
    
    # 获取第一个字符
    first_char = text[0]
    
    # 如果是英文字母
    if 'a' <= first_char.lower() <= 'z':
        return first_char.upper()
    
    # 如果是中文，转拼音
    py = pinyin(first_char, style=Style.FIRST_LETTER)
    if py and py[0] and py[0][0]:
        initial = py[0][0][0].upper()
        if 'A' <= initial <= 'Z':
            return initial
            
    return '#'
