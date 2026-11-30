# Conferir as Palavras do dia com a Bíblia Livre

As 365 passagens de `public/app/js/palavras.js` foram conferidas palavra por palavra com os arquivos-fonte oficiais da
Bíblia Livre (revisão de 12/01/2025, commit `a315a15` de github.com/blivre/BibliaLivre), em 29/11/2026.
Novo Testamento na edição Textus Receptus (`tr`).

Para conferir de novo depois de mudar alguma passagem:

```bash
git clone https://github.com/blivre/BibliaLivre /tmp/blivre
node --input-type=module -e "import {PALAVRAS} from './public/app/js/palavras.js'; import {writeFileSync} from 'fs'; writeFileSync('/tmp/palavras.json', JSON.stringify(PALAVRAS))"
python3 -I scripts/blivre/conferir.py /tmp/blivre /tmp/palavras.json /tmp/divergencias.json
```

O resultado esperado é `conferem: 365/365`. A comparação ignora só aspas e espaços (aspas de falas que começam ou
terminam fora do trecho citado), nunca palavras. Trechos parciais começam ou terminam com `…`.

`fonte.py` monta o texto corrido a partir do formato `f4`: descarta notas de rodapé e títulos de salmos, mantém as
palavras acrescentadas pelos tradutores e contorna alguns defeitos conhecidos da fonte (notas abertas sem fechamento,
notas soltas sem marcação, falta de espaço antes de palavras acrescentadas).
