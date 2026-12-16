import fs from 'node:fs'
import path from 'node:path'

const appRoot = process.argv[2] || '/app'
const rendererFile = path.join(appRoot, 'node_modules', 'minecraft-renderer', 'src', 'three', 'menuBackground', 'classic.ts')
let source = fs.readFileSync(rendererFile, 'utf8')

const importLine = "import { EntityMesh } from '../entity/EntityMesh'\n"
if (!source.includes(importLine)) {
  throw new Error('Expected ClassicMenuBackground squid import was not found; renderer source may have changed.')
}
source = source.replace(importLine, '')

const squidBlock = `    if (!isChristmas) {
      for (let i = 0; i < 20; i++) {
        const m = new EntityMesh('1.16.4', 'squid').mesh
        m.position.set(Math.random() * 30 - 15, Math.random() * 20 - 10, Math.random() * 10 - 17)
        m.rotation.set(0, Math.PI + Math.random(), -Math.PI / 4, 'ZYX')
        const v = Math.random() * 0.01
        m.children[0].onBeforeRender = () => {
          m.rotation.y += v
          m.rotation.z = (Math.cos(panoramaBox.rotation.y * 3) * Math.PI) / 4 - Math.PI / 2
        }
        group.add(m)
      }
    }
`
if (!source.includes(squidBlock)) {
  throw new Error('Expected ClassicMenuBackground floating-squid block was not found; renderer source may have changed.')
}
source = source.replace(squidBlock, '')
if (source.includes("'squid'") || source.includes('EntityMesh')) {
  throw new Error('Menu squid entity references remain after patching.')
}

fs.writeFileSync(rendererFile, source)
console.log('Patched ClassicMenuBackground: kept the panorama and removed floating squid decorations.')
