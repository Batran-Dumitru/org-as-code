# Records docs/demo.mp4 + docs/demo.gif from one live 1Claw run: vhs docs/demo.tape (from the repo root).
# Then an ffmpeg pass adds the animated build-log intro and "What I learned" outro.
Output docs/demo.mp4
Output docs/demo.gif
Set Shell bash
Set FontSize 18
Set Width 1280
Set Height 720
Set Padding 28
Set Margin 24
Set MarginFill "#d79921"
Set BorderRadius 10
Set WindowBar RingsRight
Set WindowBarSize 36
Set TypingSpeed 25ms
Set Theme "Gruvbox Light"
Set WaitPattern /build \$$/

Hide
Type "export PS1='\[\e[1;33m\]build\[\e[0m\] \$ ' && set -a && . ./.env && set +a && clear" Enter
Show
Type "# 01 goal: my 1Claw org as a YAML file; apply adds, never deletes" Enter
Type "tail -9 org.yaml" Enter
Sleep 3s
Type "# 02 plan: read-only, calls the 1Claw diff endpoint" Enter
Type "npm run -s plan" Enter
Wait@30s
Sleep 2s
Type "clear" Enter
Type "# 03 change: add an agent to the YAML, lint, plan" Enter
Type "printf '    - name: oac-demo-writer\n      description: Added by editing org.yaml\n' >> org.yaml" Enter
Type "npm run -s lint && npm run -s plan" Enter
Wait@30s
Sleep 3s
Type "clear" Enter
Type "# 04 apply, then tidy the default-vault policy 1Claw adds to every new agent" Enter
Type "npm run -s apply && npm run -s tidy" Enter
Wait@60s
Sleep 2s
Type "1claw agent list | grep oac-" Enter
Wait@30s
Sleep 4s
