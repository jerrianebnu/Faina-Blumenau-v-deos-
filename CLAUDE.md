# Fauna de Blumenau — instruções para o agente

- Projeto Remotion 4.0.547 + FFmpeg para vídeos verticais 1080×1920 (MP4 H.264/AAC).
- Agent Skills oficiais do Remotion em `.claude/skills/` (comece por `remotion-best-practices`).
- Fluxo: `npm run video -- <projeto>` (narrar → analisar → preparar → montar → renderizar). Demo: `npm run demo`.
- Identidade visual centralizada em `src/brand/theme.ts`; componentes em `src/components/`.
- Textos e opções de cada vídeo em `projetos/<projeto>/projeto.json`; originais em `input/<projeto>/` (fora do git).
- Neste ambiente de nuvem o Remotion usa o Chromium em `/opt/pw-browsers/chromium_headless_shell`
  (o download do Chrome do Remotion é bloqueado pela rede). Variável `REMOTION_BROWSER` sobrescreve.
- Animações só com `useCurrentFrame()`/`interpolate()` (nada de CSS transitions). Textos em PT-BR.
- Pedido com link(s) + instruções → use a skill `fauna-editar` (`npm run editar -- pedido.txt`).
- COR PADRÃO: tom de documentário (animais "documental", pessoas "quente"); ver skill fauna-editar.
- INTEGRIDADE: nunca gerar/alterar a aparência real dos animais (sem IA generativa, interpolação,
  mudança de cor ou velocidade sem pedido explícito). Detalhes em `.claude/skills/fauna-editar/SKILL.md`.
- MANCHETES: concisas, no MÁXIMO 3 linhas no vídeo (~75 caracteres com mancheteFonte 40). Sempre mostrar ~5 opções antes de montar.
