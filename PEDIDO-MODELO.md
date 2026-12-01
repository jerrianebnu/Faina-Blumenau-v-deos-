# Modelo de pedido de edição — padrão Fauna de Blumenau

Copie, preencha no iPhone (Notas) e envie junto com o(s) link(s) do Google Drive.
Só o **Link** é obrigatório.

```
Link: https://drive.google.com/file/d/XXXXXXXX/view?usp=sharing
Link: https://drive.google.com/file/d/YYYYYYYY/view?usp=sharing
Manchete: Indaial: Gambá-de-orelha-branca, um aliado da natureza que merece respeito e proteção
```

O vídeo sai no estilo oficial: **vinheta com sol sobre a 1ª cena → manchete em faixas brancas com bloco verde
(+ logo) → vinheta sobre a última cena, até o fim (sem tela preta)**. Vídeos curtos são usados inteiros, com o som original.

**Regra da manchete:** `LOCAL: frase` (dois-pontos só depois do local; sem travessão nem outros dois-pontos), começando pelo **bairro** (Blumenau) ou pela **cidade** (fora).
Tom de educação ambiental, conciso, sem sensacionalismo e sem nome científico.
Se preferir, mande só a descrição (ou um print) e o Claude propõe opções.

## Campos opcionais

| Campo | Para quê | Padrão |
|---|---|---|
| Duração | segundos de imagens do animal | 20 |
| Assinatura | linha extra na vinheta final (ex.: `@faunadeblumenau`) | vazio |
| Enquadramento | `automático` (horizontal aparece inteiro) · `cortar` (preenche a tela) | automático |
| Estabilizar | `sim` / `não` | sim |
| Trilha | `sim` / `não` (trilha ambiente suave por baixo do som original) | não |
| Estilo | `fauna` (oficial) · `documentário` (alternativo, vinhetas em tela verde) | fauna |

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
