import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [react(), localImageUpload()],
})

function localImageUpload() {
  const imageTypes = new Map([
    ['image/jpeg', { extension: 'jpg', signature: (file) => file.length >= 3 && file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff }],
    ['image/png', { extension: 'png', signature: (file) => file.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) }],
    ['image/webp', { extension: 'webp', signature: (file) => file.length >= 12 && file.toString('ascii', 0, 4) === 'RIFF' && file.toString('ascii', 8, 12) === 'WEBP' }],
    ['image/gif', { extension: 'gif', signature: (file) => ['GIF87a', 'GIF89a'].includes(file.toString('ascii', 0, 6)) }],
  ])
  const maxBytes = 5 * 1024 * 1024

  return {
    name: 'local-public-image-upload',
    apply: 'serve',
    configureServer(server) {
      const imageDirectory = resolve(server.config.root, 'public', 'images')

      server.middlewares.use('/__local-images', (request, response) => {
        if (request.method !== 'POST') {
          sendJson(response, 405, { error: 'Use POST para enviar uma imagem.' })
          return
        }

        const address = request.socket.remoteAddress?.replace(/^::ffff:/, '')
        if (address !== '127.0.0.1' && address !== '::1') {
          sendJson(response, 403, { error: 'Upload local permitido somente pelo próprio computador.' })
          return
        }

        const contentType = String(request.headers['content-type'] || '').split(';')[0].toLowerCase()
        const imageType = imageTypes.get(contentType)
        if (!imageType) {
          sendJson(response, 415, { error: 'Formato não suportado. Use JPEG, PNG, WebP ou GIF.' })
          return
        }

        const chunks = []
        let receivedBytes = 0
        let tooLarge = false

        request.on('data', (chunk) => {
          receivedBytes += chunk.length
          if (receivedBytes > maxBytes) {
            tooLarge = true
            chunks.length = 0
          } else if (!tooLarge) {
            chunks.push(chunk)
          }
        })

        request.on('end', async () => {
          if (tooLarge) {
            sendJson(response, 413, { error: 'A imagem deve ter no máximo 5 MB.' })
            return
          }

          const image = Buffer.concat(chunks)
          if (!image.length || !imageType.signature(image)) {
            sendJson(response, 400, { error: 'O arquivo não corresponde a uma imagem válida.' })
            return
          }

          const filename = `${randomUUID()}.${imageType.extension}`
          try {
            await mkdir(imageDirectory, { recursive: true })
            await writeFile(resolve(imageDirectory, filename), image, { flag: 'wx' })
            sendJson(response, 201, { path: `/images/${filename}` })
          } catch (error) {
            console.error('Não foi possível salvar a imagem em public/images:', error)
            sendJson(response, 500, { error: 'Não foi possível salvar a imagem localmente.' })
          }
        })

        request.on('error', (error) => {
          console.error('Falha ao receber imagem local:', error)
          if (!response.headersSent) {
            sendJson(response, 400, { error: 'Falha ao receber o arquivo de imagem.' })
          }
        })
      })
    },
  }
}

function sendJson(response, status, body) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.end(JSON.stringify(body))
}
