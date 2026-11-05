import os

def inject_code():
    target_file = 'index.html'
    if not os.path.exists(target_file):
        found = False
        for root, dirs, files in os.walk('.'):
            if 'index.html' in files:
                target_file = os.path.join(root, 'index.html')
                found = True
                break
        if not found:
            print("❌ File index.html tidak ditemukan di direktori ini!")
            return

    print(f"📄 Menemukan file: {target_file}")

    with open(target_file, 'r', encoding='utf-8') as f:
        content = f.read()

    injector_snippet = '''
    <!-- Auto Injector AM Premium -->
    <script>
    const amButton = document.createElement('a');
    amButton.href = 'amprem.html';
    amButton.innerHTML = '✨ AM Premium Gratis';
    amButton.className = 'fixed bottom-5 right-5 z-50 bg-purple-600 text-white px-4 py-3 rounded-full shadow-2xl font-bold hover:bg-purple-700 transition duration-300 flex items-center gap-2 animate-bounce';
    document.body.appendChild(amButton);
    </script>
    '''

    if "amprem.html" in content:
        print("⚠️ Fitur AM Prem sepertinya sudah ada di dalam file ini.")
        return

    if '</body>' in content:
        new_content = content.replace('</body>', injector_snippet + '\n</body>')
    else:
        new_content = content + injector_snippet

    with open(target_file, 'w', encoding='utf-8') as f:
        f.write(new_content)

    print("✨ Berhasil! Tombol AM Premium otomatis disisipkan ke website.")

if __name__ == "__main__":
    inject_code()
