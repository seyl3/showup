import re

# Read the file
with open('components/showup/views/FeedView.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace user post section - make it smaller
content = re.sub(
    r'(\{userPost && \(\s*<div className="mb-8)">',
    r'\1 max-w-sm mx-auto">',
    content
)

content = re.sub(
    r'(className="bg-white/90 backdrop-blur-sm rounded-3xl )p-6( shadow-lg border-2)',
    r'\1p-4\2',
    content,
    count=1
)

content = re.sub(
    r'(<div className="flex items-center )gap-3 mb-4(">[\s\S]*?w-)10 h-10([\s\S]*?text-)sm("\)}\s*>[\s\S]*?</div>\s*<div>\s*<p className="font-bold )text-sm(",
    r'\1gap-2 mb-3\2'8 h-8\3'xs\4'text-xs\5',
    content,
    count=1
)

# Write back
with open('components/showup/views/FeedView.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated FeedView.tsx")
