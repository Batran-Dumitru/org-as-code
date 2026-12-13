# Records docs/demo.mp4 + docs/demo.gif from one live run: vhs docs/demo.tape
Output docs/demo.mp4
Output docs/demo.gif
Set Shell bash
Set FontSize 18
Set Width 1280
Set Height 720
Set Padding 20
Set TypingSpeed 25ms
Set Theme "Catppuccin Mocha"

Hide
Type "export PS1='> ' && cd /home/ola/claude-projects/1claw-contest/Dumitru/org-as-code && set -a && . ./.env && set +a && clear" Enter
Show

Type "# org-as-code: my 1Claw org is a YAML file. 1claw apply never deletes anything." Enter
Type "cat org.yaml" Enter
Sleep 5s
Type "# Plan is read-only: it calls the 1Claw diff endpoint. Org and file agree." Enter
Type "npm run -s plan" Enter
Wait@30s
Sleep 3s
Type "clear" Enter
Type "# Now add an agent to the YAML." Enter
Type "printf '    - name: oac-demo-writer\n      description: Added by editing org.yaml\n' >> org.yaml" Enter
Type "npm run -s lint && npm run -s plan" Enter
Wait@30s
Sleep 4s
Type "clear" Enter
Type "# Apply it. Existing vaults, agents and policies are left alone." Enter
Type "npm run -s apply" Enter
Wait@40s
Sleep 3s
Type "# tidy drops the default-vault policy that 1Claw adds to new agents." Enter
Type "npm run -s tidy && 1claw agent list | grep oac-" Enter
Wait@40s
Sleep 4s
Type "npm run -s plan | tail -2" Enter
Wait@30s
Sleep 5s
