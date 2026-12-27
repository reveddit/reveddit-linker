#!/bin/bash
# icon.png is icons/icon.svg. The small sizes have drawings of their own (icons/16.svg,
# 24.svg and 32.svg), with their lines on whole pixels, so they aren't made from it.

for s in 48 128; do
    convert icon.png -resize ${s}x${s} src/icons/${s}.png
done
