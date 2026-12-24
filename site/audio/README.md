# Audio Files

## Conversion from AIF to MP4

```sh
ffmpeg -i "$SOURCE_FILE".aif -vn -c:a aac "$(string replace -r '\.aif$' '.mp4' "$TARGET_FILE.mp4")"
```
