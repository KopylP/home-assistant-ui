#!/usr/bin/env bash
# Usage: new.sh <kebab-name>. Creates assets/icons/<name>.svg with placeholder colors and prints the wiring to add.
# A Material icon needs no file: add a role to assets/mdi.ts (SKILL.md, "A Material (mdi) icon").
source "$(dirname "$0")/../../sdlc/scripts/lib.sh"
name="${1:-}"; require_kebab "$name"

write_template "assets/icons/$name.svg" "$name" <<'T'
<svg viewBox='0 0 100 140' style='width:100%;height:100%;display:block' fill='none'>{{glowLayer}}<path d='M50 20 V120' stroke='{{brass}}' stroke-width='3' stroke-linecap='round'/><ellipse cx='50' cy='128' rx='20' ry='5' fill='{{dark}}' stroke='{{brass}}' stroke-width='2.5'/></svg>
T

cat <<MSG
next, in assets/index.ts:
  import $(camel "$name")Svg from './icons/$name.svg'
  add '$name' to ICON_NAMES and '$name': $(camel "$name")Svg to the templates map
then add the failing test to assets/index.test.ts (on color, off color, no '{{' left), and run verify.sh.
MSG
