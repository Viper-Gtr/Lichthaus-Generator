import sys
h = open('index.html', encoding='utf-8').read()
k = open('kern.js', encoding='utf-8').read()
tag = '<script src="kern.js"></script>'
assert h.count(tag) == 1 and '</script' not in k
out = h.replace(tag, '<script>\n' + k + '\n</script>')
for p in sys.argv[1:]:
    open(p, 'w', encoding='utf-8', newline='\n').write(out)
print(len(out))
