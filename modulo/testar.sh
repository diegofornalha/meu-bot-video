#!/bin/sh
printf 'ferramenta\testudio\tPágina do Estúdio de vídeo em 127.0.0.1:8865\n'
if curl -fsS "http://127.0.0.1:8865/api/saude" >/dev/null 2>&1; then echo "teste=ok"; else echo "teste=erro a página não respondeu em 127.0.0.1:8865"; fi
