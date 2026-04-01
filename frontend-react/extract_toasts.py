import re
import os
import json

def extract_toasts(directory):
    toast_pattern = re.compile(r'toast\(\s*\{([\s\S]*?)\}\s*\)', re.MULTILINE)
    results = {}

    for root, _, files in os.walk(directory):
        for file in files:
            if file.endswith(('.tsx', '.ts')):
                path = os.path.join(root, file)
                with open(path, 'r', encoding='utf-8') as f:
                    content = f.read()
                    matches = toast_pattern.findall(content)
                    if matches:
                        results[path] = []
                        for match in matches:
                            # Simple extraction of key-value pairs
                            data = {}
                            for line in match.split('\n'):
                                line = line.strip()
                                if line.startswith('title:'):
                                    data['title'] = line.replace('title:', '').strip(' ,')
                                elif line.startswith('description:'):
                                    data['description'] = line.replace('description:', '').strip(' ,')
                                elif line.startswith('variant:'):
                                    data['variant'] = line.replace('variant:', '').strip(' ,')
                            if data:
                                results[path].append(data)
    return results

if __name__ == "__main__":
    src_dir = '/Users/zimbazo/Documents/Cursor/Darandare IT Forum/Darandare-web/frontend-react/src'
    data = extract_toasts(src_dir)
    print(json.dumps(data, indent=2, ensure_ascii=False))
