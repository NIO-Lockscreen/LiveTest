#!/bin/sh
# eSpeak NG baseline (apt install espeak-ng). [[sUf'i:A]] stresses «Sofia» on -fi-.   sh render_espeak.sh <out dir>
espeak-ng -v nb+Annie -s 150 -w "$1/espeak-Annie.wav" "Hei, [[sUf'i:A]]! Skal vi fly til månen i dag?"
