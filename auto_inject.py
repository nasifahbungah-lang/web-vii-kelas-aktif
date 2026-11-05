import os

def inject_menu():
    target_file = 'index.html'
    if not os.path.exists(target_file):
        found = False
        for root, dirs, files in os.walk('.'):
            if 'index.html' in files:
                target_file = os.path.join(root, 'index.html')
                found = True
                break
        if not found:
            print("❌ File index.html tidak ditemukan!")
            return

    print(f"📄 Menemukan file: {target_file}")

    with open(target_file, 'r', encoding='utf-8') as f:
        content = f.read()

    menu_snippet = '''
    <a href="amprem.html" class="px-3 py-2 bg-purple-600/30 border border-purple-500/50 hover:bg-purple-600 text-purple-200 hover:text-white rounded-xl text-center font-medium transition duration-200 flex items-center justify-center gap-1">
        ✨ AM Prem
    </a>
    '''

    if "amprem.html" in content:
        print("⚠️ Menu AM Prem sepertinya sudah ada di dalam file ini.")
        return

    if 'Cari Preset TikTok' in content:
        new_content = content.replace('Cari Preset TikTok</a>', 'Cari Preset TikTok</a>\n' + menu_snippet)
    elif '</nav>' in content:
        new_content = content.replace('</nav>', menu_snippet + '\n</nav>')
    else:
        new_content = content.replace('</body>', menu_snippet + '\n</body>')

    with open(target_file, 'w', encoding='utf-8') as f:
        f.write(new_content)

    print("✨ Berhasil! Menu AM Prem otomatis ditambahkan ke navigasi website.")

if __name__ == "__main__":
    inject_menu()
