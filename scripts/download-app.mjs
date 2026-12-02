// Downloads the latest Sauce Labs My Demo App build into ./apps
//   node scripts/download-app.mjs android   -> the release APK (not the androidTest one)
//   node scripts/download-app.mjs ios       -> the iOS Simulator build (.zip with the .app inside)
import fs from 'node:fs'
import path from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const platform = process.argv[2]
const sources = {
    android: {
        repo: 'saucelabs/my-demo-app-android',
        pick: (name) => name.endsWith('.apk') && !name.toLowerCase().includes('androidtest'),
    },
    ios: {
        repo: 'saucelabs/my-demo-app-ios',
        pick: (name) => name.toLowerCase().includes('simulator') && name.endsWith('.zip'),
    },
}

const source = sources[platform]
if (!source) {
    console.error('Usage: node scripts/download-app.mjs android|ios')
    process.exit(1)
}

const release = await fetch(`https://api.github.com/repos/${source.repo}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json' },
}).then((response) => {
    if (!response.ok) {
        throw new Error(`GitHub answered ${response.status} for ${source.repo}`)
    }
    return response.json()
})

const asset = release.assets.find((a) => source.pick(a.name))
if (!asset) {
    console.error(`No matching file in release ${release.tag_name}. Files: ${release.assets.map((a) => a.name).join(', ')}`)
    process.exit(1)
}

const target = path.join(import.meta.dirname, '..', 'apps', asset.name)
fs.mkdirSync(path.dirname(target), { recursive: true })
console.log(`Downloading ${asset.name} (${release.tag_name}, ${(asset.size / 1e6).toFixed(1)} MB)`)
const response = await fetch(asset.browser_download_url)
await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(target))
console.log(`Saved to ${target}`)
