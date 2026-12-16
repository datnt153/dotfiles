# Datnt114's dotfiles

Dotfiles + Ansible automation cho workstation/dev machine.

## Quick Setup

**Ubuntu/Debian**

```bash
sudo apt install -y ansible
git clone https://github.com/datnt153/dotfiles.git ~/dotfiles
cd ~/dotfiles/ansible && ansible-playbook playbooks/setup_workstation.yml --ask-become-pass
```

**macOS** (cần [Homebrew](https://brew.sh) + `xcode-select --install` trước)

```bash
brew install ansible
git clone https://github.com/datnt153/dotfiles.git ~/dotfiles
cd ~/dotfiles/ansible && ansible-playbook playbooks/setup_workstation.yml
```

**Tuỳ chọn — sync vault Obsidian từ máy home** (Syncthing qua Tailscale, cần SSH được tới `home-rtx3090`):

```bash
cd ~/dotfiles/ansible && ansible-playbook playbooks/setup_workstation.yml -e syncthing_obsidian=true
```

Mỗi role tự chọn `apt` (Debian) hoặc `homebrew` (Darwin) theo `ansible_os_family`.

> Chi tiết: [docs/SERVER_SETUP.md](docs/SERVER_SETUP.md)

## Configs

| Config | Path | Mô tả |
|--------|------|--------|
| zsh | `.zshrc` | Antigen, p10k, fzf, aliases |
| tmux | `.tmux.conf` | Tokyo Night theme, TPM plugins |
| kitty | `.config/kitty/` | GPU terminal emulator |
| alacritty | `.config/alacritty/` | Terminal emulator |
| neovim | `.config/nvim/` | LazyVim starter |
| Claude Code | `.claude/` | Settings, hooks, CLAUDE.md |
| Amp | `.config/amp/` | AI coding assistant |
| Factory | `.factory/` | Droid AI assistant |

## AI Tools — Co-author Disabled

Tất cả AI tools đều tắt co-author trong commit messages:

- **Claude Code**: `CLAUDE.md` → `Dont have co-auth`
- **Amp**: `"amp.git.commit.coauthor.enabled": false`
- **Factory**: `"includeCoAuthoredByDroid": false`

## Ansible Roles

| Role | Packages |
|------|----------|
| common | curl, wget, htop, tree, ncdu, duf, rsync, zip, unzip, fastfetch, stow, jq, dust |
| dev_tools | git, gh (GitHub CLI), zsh, tmux, fzf, git-lfs, uv, TPM, antigen, psql (+ node, diff-so-fancy trên macOS) (+ python3, build-essential trên Ubuntu) |
| docker | docker-ce, docker-ce-cli, containerd.io, docker-buildx-plugin, docker-compose-plugin (+ thêm user vào group `docker`) — chỉ Ubuntu |
| media_tools | ffmpeg |
| apps | kitty, alacritty, amp, droid, agy (+ Docker Desktop, Obsidian, Claude, Codex, Antigravity, Meslo Nerd Font trên macOS) |
| tailscale | Tailscale app (macOS) / tailscaled (Ubuntu) — đăng nhập thủ công |
| dotfiles | Clone repo + `stow --adopt .` |
| neovim | Neovim (GitHub release trên Ubuntu) + LazyVim, ripgrep, fd, lazygit, tree-sitter CLI, Mason tools |
| syncthing | (tuỳ chọn, macOS) Syncthing + ghép cặp với home, nhận folder Obsidian về `~/obsidians/datnt114` |

## Requirements

- Ubuntu/Debian hoặc macOS (Apple Silicon, Homebrew)
- [Nerd Font](https://www.nerdfonts.com/font-downloads) (cho icons)

## Manual Stow (không dùng Ansible)

```bash
cd ~/dotfiles && stow .
```

## Reference

- [nikolovlazar dotfiles](https://github.com/nikolovlazar/dotfiles/)
- [tokyo-night-tmux](https://github.com/janoamaral/tokyo-night-tmux)
