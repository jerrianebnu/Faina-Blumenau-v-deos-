# Modelo de pedido de edição — padrão Fauna de Blumenau

Copie, preencha no iPhone (Notas) e envie junto com o(s) link(s) do Google Drive.
Só o **Link** é obrigatório.

```
Link: https://drive.google.com/file/d/XXXXXXXX/view?usp=sharing
Link: https://drive.google.com/file/d/YYYYYYYY/view?usp=sharing
Manchete: Guardiões da Mata Atlântica
Crédito final: Imagens: Seu Nome
```

O vídeo sai assim: **vinheta inicial (2,6 s) → melhores cenas, com a manchete no primeiro plano → vinheta final com o crédito**.
Nenhum outro texto aparece sobre as imagens.

## Campos opcionais

| Campo | Para quê | Padrão |
|---|---|---|
| Duração | segundos de imagens do animal | 20 |
| Assinatura | linha extra na vinheta final (ex.: `@faunadeblumenau`) | vazio |
| Enquadramento | `automático` (horizontal aparece inteiro) · `cortar` (preenche a tela) | automático |
| Estabilizar | `sim` / `não` | sim |
| Trilha | `sim` / `não` (trilha ambiente suave; o som original é mantido) | sim |

### Só quando você pedir (desligados no padrão)

| Campo | Efeito |
|---|---|
| `Narração: <texto>` · `Narração: gravação` | voz sintética lendo o texto · sua gravação (.m4a enviado nos links) |
| `Legendas: sim` | legendas da narração |
| `Espécie: …` + `Nome científico: …` + `Mostrar espécie: sim` | ficha da espécie |
| `Local: …` + `Mostrar local: sim` | local no topo |

## Google Drive (no iPhone)

1. App Google Drive → **+** → Enviar → escolha o vídeo em Fotos.
2. No arquivo: **⋯ → Compartilhar → Acesso geral → "Qualquer pessoa com o link"** (Leitor).
3. **⋯ → Copiar link** e cole no pedido. Um link por arquivo (links de pasta não funcionam).
