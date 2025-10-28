const appState = new Map()
const layers = new Map()
const additionalSocials = new Map()
const oneOfOnes = new Map()

let layerCounter = 0
let draggedLayerId = null
let generatedNFTs = []
let metadata = {}
let rarityReport = {}

const MAX_LAYERS = 25
const MAX_SUPPLY = 10000
const BATCH_SIZE = 200
const MAX_TRAITS_PER_LAYER = 1000
const MAX_ONEOFONES = 25

const RARITY_TIERS = {
  mythical: { percentage: 1.5, range: [1, 15] },
  legendary: { percentage: 4.0, range: [16, 55] },
  epic: { percentage: 7.5, range: [56, 130] },
  rare: { percentage: 14.5, range: [131, 275] },
  uncommon: { percentage: 27.5, range: [276, 550] },
  common: { percentage: 45.0, range: [551, 1000] }
}

function init() {
  appState.set('currentTab', 'home')
  appState.set('totalSupply', 0)
  appState.set('generationTime', 0)
  appState.set('oneOfOneEnabled', false)
  appState.set('oneOfOneCount', 0)
  
  setupEventListeners()
  updateMetadataPreview()
}

function setupEventListeners() {
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      const tabName = e.target.dataset.tab
      navigateToTab(tabName)
    })
  })
  
  document.getElementById('start-create-btn').addEventListener('click', () => {
    navigateToTab('create')
  })
  
  document.getElementById('add-layer-btn').addEventListener('click', addLayer)
  document.getElementById('next-config-btn').addEventListener('click', navigateToConfig)
  document.getElementById('next-config-from-oneofone-btn').addEventListener('click', navigateToConfigFromOneOfOne)
  document.getElementById('config-form').addEventListener('submit', handleGenerate)
  document.getElementById('regenerate-btn').addEventListener('click', handleRegenerate)
  document.getElementById('return-home-btn').addEventListener('click', () => {
    navigateToTab('home')
    resetApp()
  })
  
  document.getElementById('enable-oneofone').addEventListener('change', handleOneOfOneToggle)
  document.getElementById('oneofone-count').addEventListener('input', handleOneOfOneCountChange)
  
  document.getElementById('additional-social').addEventListener('change', handleAdditionalSocial)
  
  document.getElementById('project-name').addEventListener('input', updateConfigMetadataPreview)
  document.getElementById('collection-name').addEventListener('input', updateConfigMetadataPreview)
  document.getElementById('total-supply').addEventListener('input', updateConfigMetadataPreview)
  document.getElementById('description').addEventListener('input', updateConfigMetadataPreview)
  document.getElementById('creator-name').addEventListener('input', updateConfigMetadataPreview)
  document.getElementById('twitter').addEventListener('input', updateConfigMetadataPreview)
  document.getElementById('discord').addEventListener('input', updateConfigMetadataPreview)
  document.getElementById('website').addEventListener('input', updateConfigMetadataPreview)
  document.getElementById('royalty-address').addEventListener('input', updateConfigMetadataPreview)
  document.getElementById('royalty-percentage').addEventListener('input', updateConfigMetadataPreview)
  
  document.getElementById('download-metadata-btn').addEventListener('click', downloadMetadata)
  document.getElementById('download-images-btn').addEventListener('click', downloadImages)
  document.getElementById('download-rarity-btn').addEventListener('click', downloadRarityReport)
}

function navigateToTab(tabName) {
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.classList.remove('active')
  })
  const targetTab = document.querySelector(`[data-tab="${tabName}"]`)
  if (targetTab) {
    targetTab.classList.add('active')
  }
  
  document.querySelectorAll('.screen').forEach(screen => {
    screen.classList.remove('active')
  })
  const targetScreen = document.getElementById(`${tabName}-screen`)
  if (targetScreen) {
    targetScreen.classList.add('active')
  }
  
  appState.set('currentTab', tabName)
}

function handleOneOfOneToggle(e) {
  const enabled = e.target.checked
  appState.set('oneOfOneEnabled', enabled)
  
  const countContainer = document.getElementById('oneofone-count-container')
  if (enabled) {
    countContainer.style.display = 'block'
    const count = parseInt(document.getElementById('oneofone-count').value)
    appState.set('oneOfOneCount', count)
  } else {
    countContainer.style.display = 'none'
    appState.set('oneOfOneCount', 0)
    oneOfOnes.clear()
  }
}

function handleOneOfOneCountChange(e) {
  const count = parseInt(e.target.value) || 1
  appState.set('oneOfOneCount', count)
  document.getElementById('oneofone-total').textContent = count
}

function addLayer() {
  if (layers.size >= MAX_LAYERS) {
    alert(`Maximum ${MAX_LAYERS} layers allowed`)
    return
  }
  
  layerCounter++
  const layerId = `layer-${layerCounter}`
  
  const layerData = {
    id: layerId,
    folderName: '',
    files: [],
    includeName: false,
    hide: false,
    order: layers.size
  }
  
  layers.set(layerId, layerData)
  renderLayers()
  updateMetadataPreview()
}

function renderLayers() {
  const layerList = document.getElementById('layer-list')
  layerList.innerHTML = ''
  
  const sortedLayers = Array.from(layers.values()).sort((a, b) => a.order - b.order)
  
  sortedLayers.forEach(layer => {
    const layerElement = createLayerElement(layer)
    layerList.appendChild(layerElement)
  })
}

function createLayerElement(layer) {
  const div = document.createElement('div')
  div.className = 'layer-item'
  div.draggable = true
  div.dataset.layerId = layer.id
  
  div.addEventListener('dragstart', handleDragStart)
  div.addEventListener('dragover', handleDragOver)
  div.addEventListener('drop', handleDrop)
  div.addEventListener('dragend', handleDragEnd)
  
  const handle = document.createElement('span')
  handle.className = 'layer-handle'
  handle.textContent = '≡'
  
  const controls = document.createElement('div')
  controls.className = 'layer-controls'
  
  const nameCheckbox = document.createElement('div')
  nameCheckbox.className = 'layer-checkbox'
  const nameInput = document.createElement('input')
  nameInput.type = 'checkbox'
  nameInput.checked = layer.includeName
  nameInput.addEventListener('change', (e) => {
    layer.includeName = e.target.checked
    updateMetadataPreview()
  })
  const nameLabel = document.createElement('span')
  nameLabel.textContent = 'Name'
  nameCheckbox.appendChild(nameInput)
  nameCheckbox.appendChild(nameLabel)
  
  const hideCheckbox = document.createElement('div')
  hideCheckbox.className = 'layer-checkbox'
  const hideInput = document.createElement('input')
  hideInput.type = 'checkbox'
  hideInput.checked = layer.hide
  hideInput.addEventListener('change', (e) => {
    layer.hide = e.target.checked
    updateCanvasPreview()
    updateMetadataPreview()
  })
  const hideLabel = document.createElement('span')
  hideLabel.textContent = 'Hide'
  hideCheckbox.appendChild(hideInput)
  hideCheckbox.appendChild(hideLabel)
  
  controls.appendChild(nameCheckbox)
  controls.appendChild(hideCheckbox)
  
  const dropzone = document.createElement('div')
  dropzone.className = 'layer-dropzone'
  
  if (layer.folderName) {
    dropzone.textContent = layer.folderName
    dropzone.style.border = '1px solid var(--primary)'
  } else {
    dropzone.textContent = 'Drag folder here'
  }
  
  dropzone.addEventListener('dragover', handleFolderDragOver)
  dropzone.addEventListener('drop', (e) => handleFolderDrop(e, layer.id))
  dropzone.addEventListener('dragleave', handleFolderDragLeave)
  
  const layerName = document.createElement('div')
  layerName.className = 'layer-name'
  layerName.textContent = layer.folderName ? layer.folderName.toLowerCase() : ''
  
  const deleteBtn = document.createElement('button')
  deleteBtn.className = 'layer-delete'
  deleteBtn.innerHTML = '🗑'
  deleteBtn.addEventListener('click', (e) => {
    e.stopPropagation()
    deleteLayer(layer.id)
  })
  
  div.appendChild(handle)
  div.appendChild(controls)
  div.appendChild(dropzone)
  div.appendChild(layerName)
  div.appendChild(deleteBtn)
  
  return div
}

function deleteLayer(layerId) {
  layers.delete(layerId)
  
  const remainingLayers = Array.from(layers.values()).sort((a, b) => a.order - b.order)
  remainingLayers.forEach((layer, index) => {
    layer.order = index
  })
  
  renderLayers()
  updateCanvasPreview()
  updateMetadataPreview()
}

function handleDragStart(e) {
  draggedLayerId = e.target.dataset.layerId
  e.target.style.opacity = '0.5'
}

function handleDragOver(e) {
  e.preventDefault()
  return false
}

function handleDrop(e) {
  e.preventDefault()
  
  if (!draggedLayerId) return
  
  const targetLayerId = e.currentTarget.dataset.layerId
  if (draggedLayerId === targetLayerId) return
  
  const draggedLayer = layers.get(draggedLayerId)
  const targetLayer = layers.get(targetLayerId)
  
  const draggedOrder = draggedLayer.order
  draggedLayer.order = targetLayer.order
  targetLayer.order = draggedOrder
  
  renderLayers()
  updateMetadataPreview()
  updateCanvasPreview()
  
  return false
}

function handleDragEnd(e) {
  e.target.style.opacity = '1'
  draggedLayerId = null
}

function handleFolderDragOver(e) {
  e.preventDefault()
  e.stopPropagation()
  e.currentTarget.classList.add('dragover')
}

function handleFolderDragLeave(e) {
  e.currentTarget.classList.remove('dragover')
}

async function handleFolderDrop(e, layerId) {
  e.preventDefault()
  e.stopPropagation()
  e.currentTarget.classList.remove('dragover')
  
  const items = e.dataTransfer.items
  
  for (let i = 0; i < items.length; i++) {
    const item = items[i].webkitGetAsEntry()
    
    if (item && item.isDirectory) {
      const folderName = item.name
      const files = await readDirectory(item)
      
      const pngFiles = files.filter(f => f.name.toLowerCase().endsWith('.png'))
      
      if (pngFiles.length === 0) {
        alert('No PNG files found in folder')
        return
      }
      
      if (pngFiles.length > MAX_TRAITS_PER_LAYER) {
        alert(`Maximum ${MAX_TRAITS_PER_LAYER} traits per layer. Please reduce files.`)
        return
      }
      
      const hasInvalidChars = /["\\]/.test(folderName)
      if (hasInvalidChars) {
        alert(`⚠️ Invalid Folder Name\n"${folderName}" contains invalid characters (" or \\)\nPlease rename the folder using only letters, numbers, spaces, and symbols`)
        return
      }
      
      const layer = layers.get(layerId)
      layer.folderName = folderName
      layer.files = pngFiles
      
      renderLayers()
      updateCanvasPreview()
      updateMetadataPreview()
      
      break
    }
  }
}

function readDirectory(directoryEntry) {
  return new Promise((resolve) => {
    const reader = directoryEntry.createReader()
    const files = []
    
    reader.readEntries(async (entries) => {
      for (const entry of entries) {
        if (entry.isFile) {
          const file = await new Promise((res) => {
            entry.file(res)
          })
          files.push(file)
        }
      }
      resolve(files)
    })
  })
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}

async function updateCanvasPreview() {
  const canvas = document.getElementById('preview-canvas')
  const ctx = canvas.getContext('2d')
  
  canvas.width = 500
  canvas.height = 500
  
  ctx.fillStyle = '#1a1a1a'
  ctx.fillRect(0, 0, 500, 500)
  
  const sortedLayers = Array.from(layers.values())
    .filter(layer => layer.files.length > 0 && !layer.hide)
    .sort((a, b) => a.order - b.order)
  
  if (sortedLayers.length === 0) {
    return
  }
  
  try {
    const loadedImages = []
    
    for (const layer of sortedLayers) {
      const file = layer.files[0]
      const image = await loadImage(file)
      loadedImages.push(image)
    }
    
    if (loadedImages.length === 0) return
    
    const baseImage = loadedImages[0]
    const scale = Math.min(500 / baseImage.width, 500 / baseImage.height, 1)
    const scaledWidth = Math.floor(baseImage.width * scale)
    const scaledHeight = Math.floor(baseImage.height * scale)
    
    const offsetX = Math.floor((500 - scaledWidth) / 2)
    const offsetY = Math.floor((500 - scaledHeight) / 2)
    
    for (let i = loadedImages.length - 1; i >= 0; i--) {
      ctx.drawImage(loadedImages[i], offsetX, offsetY, scaledWidth, scaledHeight)
    }
  } catch (error) {
    console.error('Canvas preview error:', error)
  }
}

function updateMetadataPreview() {
  const preview = document.getElementById('metadata-preview')
  const metadata = generateSampleMetadata()
  preview.textContent = JSON.stringify(metadata, null, 2)
}

function generateSampleMetadata() {
  const sortedLayers = Array.from(layers.values()).sort((a, b) => a.order - b.order)
  
  const metadata = {
    "1": {
      "project": "Not set yet",
      "collection": "Not set yet",
      "policyId": "PLACEHOLDER_POLICY_ID",
      "edition": "1/10000",
      "name": "Will be generated",
      "description": "Not set yet"
    }
  }
  
  sortedLayers.forEach(layer => {
    if (layer.folderName && layer.files.length > 0) {
      const traitKey = layer.folderName.toLowerCase()
      const fileName = layer.files[0].name
      metadata["1"][traitKey] = fileName.replace('.png', '')
    }
  })
  
  metadata["1"]["creator"] = "Not set yet"
  metadata["1"]["mediaType"] = "image/png"
  metadata["1"]["image"] = "ipfs://PLACEHOLDER"
  metadata["1"]["royalty_address"] = "Not set yet"
  metadata["1"]["royalty_percentage"] = 0
  
  return metadata
}

function updateConfigMetadataPreview() {
  const preview = document.getElementById('config-metadata-preview')
  if (!preview) return
  
  const sortedLayers = Array.from(layers.values()).sort((a, b) => a.order - b.order)
  
  const projectName = document.getElementById('project-name').value.trim()
  const collectionName = document.getElementById('collection-name').value.trim()
  const totalSupply = document.getElementById('total-supply').value
  const description = document.getElementById('description').value.trim()
  const creatorName = document.getElementById('creator-name').value.trim()
  const twitter = document.getElementById('twitter').value.trim()
  const discord = document.getElementById('discord').value.trim()
  const website = document.getElementById('website').value.trim()
  const royaltyAddress = document.getElementById('royalty-address').value.trim()
  const royaltyPercentage = document.getElementById('royalty-percentage').value
  
  const metadata = {
    "1": {}
  }
  
  if (projectName) {
    metadata["1"]["project"] = projectName
  }
  metadata["1"]["collection"] = collectionName || "Not set yet"
  metadata["1"]["policyId"] = "PLACEHOLDER_POLICY_ID"
  metadata["1"]["edition"] = `1/${totalSupply || 10000}`
  metadata["1"]["name"] = "Will be generated"
  metadata["1"]["description"] = description || "Not set yet"
  
  sortedLayers.forEach(layer => {
    if (layer.folderName && layer.files.length > 0) {
      const traitKey = layer.folderName.toLowerCase()
      const fileName = layer.files[0].name
      metadata["1"][traitKey] = fileName.replace('.png', '')
    }
  })
  
  metadata["1"]["creator"] = creatorName || "Not set yet"
  
  if (twitter) metadata["1"]["twitter"] = twitter
  if (discord) metadata["1"]["discord"] = discord
  if (website) metadata["1"]["website"] = website
  
  metadata["1"]["mediaType"] = "image/png"
  metadata["1"]["image"] = "ipfs://PLACEHOLDER"
  metadata["1"]["royalty_address"] = royaltyAddress || "Not set yet"
  metadata["1"]["royalty_percentage"] = parseInt(royaltyPercentage) || 0
  
  preview.textContent = JSON.stringify(metadata, null, 2)
}

function navigateToConfig() {
  const hasLayers = Array.from(layers.values()).some(layer => layer.files.length > 0)
  
  if (!hasLayers) {
    alert('Please add at least one layer before continuing')
    return
  }
  
  const hasEmptyLayers = Array.from(layers.values()).some(layer => layer.files.length === 0)
  
  if (hasEmptyLayers) {
    alert('All layers must have folders assigned. Please remove empty layers or add folders.')
    return
  }
  
  const oneOfOneEnabled = appState.get('oneOfOneEnabled')
  
  if (oneOfOneEnabled) {
    const count = appState.get('oneOfOneCount')
    document.getElementById('oneofone-total').textContent = count
    renderOneOfOnes()
    navigateToTab('oneofone')
  } else {
    navigateToTab('config')
    updateConfigMetadataPreview()
  }
}

function renderOneOfOnes() {
  const list = document.getElementById('oneofone-list')
  list.innerHTML = ''
  
  const count = appState.get('oneOfOneCount')
  const sortedLayers = Array.from(layers.values()).sort((a, b) => a.order - b.order)
  
  for (let i = 1; i <= count; i++) {
    if (!oneOfOnes.has(i)) {
      oneOfOnes.set(i, {
        number: i,
        traits: new Map()
      })
    }
    
    const oneOfOne = oneOfOnes.get(i)
    const item = document.createElement('div')
    item.className = 'oneofone-item'
    
    const title = document.createElement('h3')
    title.textContent = `1/1 NFT #${i}`
    item.appendChild(title)
    
    const layersContainer = document.createElement('div')
    layersContainer.className = 'oneofone-layers'
    
    sortedLayers.forEach(layer => {
      const slot = document.createElement('div')
      slot.className = 'oneofone-layer-slot'
      
      const dropzone = document.createElement('div')
      dropzone.className = 'oneofone-dropzone'
      dropzone.dataset.oneofoneNumber = i
      dropzone.dataset.layerName = layer.folderName.toLowerCase()
      
      const existingTrait = oneOfOne.traits.get(layer.folderName.toLowerCase())
      if (existingTrait) {
        dropzone.textContent = `${layer.folderName}: ${existingTrait.name.replace('.png', '')}`
        dropzone.classList.add('filled')
      } else {
        dropzone.textContent = `Drop ${layer.folderName} PNG here`
      }
      
      dropzone.addEventListener('dragover', handleOneOfOneDragOver)
      dropzone.addEventListener('drop', handleOneOfOneDrop)
      dropzone.addEventListener('dragleave', handleOneOfOneDragLeave)
      
      const deleteBtn = document.createElement('button')
      deleteBtn.className = 'oneofone-delete'
      deleteBtn.innerHTML = '🗑'
      deleteBtn.addEventListener('click', () => {
        oneOfOne.traits.delete(layer.folderName.toLowerCase())
        renderOneOfOnes()
      })
      
      slot.appendChild(dropzone)
      slot.appendChild(deleteBtn)
      layersContainer.appendChild(slot)
    })
    
    item.appendChild(layersContainer)
    list.appendChild(item)
  }
}

function handleOneOfOneDragOver(e) {
  e.preventDefault()
  e.stopPropagation()
  e.currentTarget.classList.add('dragover')
}

function handleOneOfOneDragLeave(e) {
  e.currentTarget.classList.remove('dragover')
}

async function handleOneOfOneDrop(e) {
  e.preventDefault()
  e.stopPropagation()
  e.currentTarget.classList.remove('dragover')
  
  const oneofoneNumber = parseInt(e.currentTarget.dataset.oneofoneNumber)
  const layerName = e.currentTarget.dataset.layerName
  
  const files = e.dataTransfer.files
  
  if (files.length === 0) return
  
  const file = files[0]
  
  if (!file.name.toLowerCase().endsWith('.png')) {
    alert('Only PNG files are allowed')
    return
  }
  
  const oneOfOne = oneOfOnes.get(oneofoneNumber)
  oneOfOne.traits.set(layerName, {
    name: file.name,
    file: file
  })
  
  renderOneOfOnes()
}

function navigateToConfigFromOneOfOne() {
  const count = appState.get('oneOfOneCount')
  
  for (let i = 1; i <= count; i++) {
    const oneOfOne = oneOfOnes.get(i)
    const sortedLayers = Array.from(layers.values()).sort((a, b) => a.order - b.order)
    
    if (oneOfOne.traits.size !== sortedLayers.length) {
      alert(`1/1 NFT #${i} is incomplete. Please add all layer traits.`)
      return
    }
  }
  
  navigateToTab('config')
  updateConfigMetadataPreview()
}

function handleAdditionalSocial(e) {
  const value = e.target.value
  const container = document.getElementById('additional-social-fields')
  
  if (value === 'none') {
    additionalSocials.clear()
    container.innerHTML = ''
    return
  }
  
  if (additionalSocials.has(value)) {
    return
  }
  
  const fieldDiv = document.createElement('label')
  const fieldName = value === 'custom' ? 'Custom Platform' : value.charAt(0).toUpperCase() + value.slice(1)
  
  fieldDiv.innerHTML = `
    <span>${fieldName}</span>
    <div style="display: flex; gap: 0.5rem;">
      <input type="url" id="social-${value}" placeholder="https://...">
      <button type="button" class="secondary-btn" onclick="removeAdditionalSocial('${value}')">×</button>
    </div>
  `
  
  container.appendChild(fieldDiv)
  additionalSocials.set(value, '')
}

function removeAdditionalSocial(key) {
  additionalSocials.delete(key)
  const input = document.getElementById(`social-${key}`)
  if (input) {
    input.parentElement.parentElement.remove()
  }
}

async function handleGenerate(e) {
  e.preventDefault()
  
  const projectName = document.getElementById('project-name').value.trim()
  const collectionName = document.getElementById('collection-name').value.trim()
  const totalSupply = parseInt(document.getElementById('total-supply').value)
  const description = document.getElementById('description').value.trim()
  const creatorName = document.getElementById('creator-name').value.trim()
  const twitter = document.getElementById('twitter').value.trim()
  const discord = document.getElementById('discord').value.trim()
  const website = document.getElementById('website').value.trim()
  const royaltyAddress = document.getElementById('royalty-address').value.trim()
  const royaltyPercentage = parseInt(document.getElementById('royalty-percentage').value)
  
  const additionalSocialsData = {}
  additionalSocials.forEach((value, key) => {
    const input = document.getElementById(`social-${key}`)
    if (input && input.value.trim()) {
      additionalSocialsData[key] = input.value.trim()
    }
  })
  
  const config = {
    projectName: projectName || null,
    collectionName,
    totalSupply,
    description,
    creatorName,
    twitter: twitter || null,
    discord: discord || null,
    website: website || null,
    royaltyAddress,
    royaltyPercentage,
    additionalSocials: additionalSocialsData
  }
  
  appState.set('config', config)
  appState.set('totalSupply', totalSupply)
  
  navigateToTab('complete')
  
  document.getElementById('generating-status').style.display = 'block'
  document.getElementById('complete-status').style.display = 'none'
  document.getElementById('progress-bar').style.width = '0%'
  document.getElementById('progress-text').textContent = '0%'
  
  const startTime = Date.now()
  
  await generateCollection(config)
  
  const endTime = Date.now()
  const totalSeconds = Math.floor((endTime - startTime) / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  
  appState.set('generationTime', `${minutes} minutes ${seconds} seconds`)
  
  document.getElementById('generating-status').style.display = 'none'
  document.getElementById('complete-status').style.display = 'block'
  
  document.getElementById('generation-stats').textContent = 
    `Generated ${totalSupply.toLocaleString()} unique NFTs\nTime: ${minutes} minutes ${seconds} seconds`
}

async function generateCollection(config) {
  generatedNFTs = []
  metadata = {}
  
  const sortedLayers = Array.from(layers.values()).sort((a, b) => a.order - b.order)
  const totalSupply = config.totalSupply
  const oneOfOneCount = appState.get('oneOfOneCount')
  const randomCount = totalSupply - oneOfOneCount
  
  let currentNumber = 1
  
  if (oneOfOneCount > 0) {
    for (let i = 1; i <= oneOfOneCount; i++) {
      const oneOfOne = oneOfOnes.get(i)
      await generateOneOfOneNFT(sortedLayers, config, oneOfOne, currentNumber)
      currentNumber++
      
      const progress = Math.floor((currentNumber / totalSupply) * 100)
      document.getElementById('progress-bar').style.width = `${progress}%`
      document.getElementById('progress-text').textContent = `${progress}%`
    }
  }
  
  const assignments = []
  
  for (let i = 0; i < randomCount; i++) {
    const assignment = {
      number: currentNumber + i,
      traits: {},
      indices: {}
    }
    
    sortedLayers.forEach(layer => {
      const selectedIndex = selectWeightedRandom(layer)
      const selectedFile = layer.files[selectedIndex]
      
      assignment.traits[layer.id] = selectedFile.name.replace('.png', '')
      assignment.indices[layer.id] = selectedIndex
    })
    
    assignments.push(assignment)
  }
  
  const batches = Math.ceil(randomCount / BATCH_SIZE)
  
  for (let batch = 0; batch < batches; batch++) {
    const batchStart = batch * BATCH_SIZE
    const batchEnd = Math.min((batch + 1) * BATCH_SIZE, randomCount)
    
    await generateBatch(sortedLayers, config, assignments, batchStart, batchEnd, currentNumber)
    
    const progress = Math.floor(((currentNumber + batchEnd) / totalSupply) * 100)
    document.getElementById('progress-bar').style.width = `${progress}%`
    document.getElementById('progress-text').textContent = `${progress}%`
  }
  
  generateRarityReport(sortedLayers, config, assignments, oneOfOneCount)
  
  document.getElementById('progress-bar').style.width = '100%'
  document.getElementById('progress-text').textContent = '100%'
}

async function generateOneOfOneNFT(sortedLayers, config, oneOfOne, nftNumber) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  
  const visibleLayers = sortedLayers.filter(layer => !layer.hide)
  
  if (visibleLayers.length === 0) return
  
  try {
    const firstTrait = oneOfOne.traits.get(visibleLayers[0].folderName.toLowerCase())
    const baseImage = await loadImage(firstTrait.file)
    
    canvas.width = baseImage.width
    canvas.height = baseImage.height
    
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    for (let i = visibleLayers.length - 1; i >= 0; i--) {
const layer = visibleLayers[i]
      const layerKey = layer.folderName.toLowerCase()
      const trait = oneOfOne.traits.get(layerKey)
      if (trait) {
        const image = await loadImage(trait.file)
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      }
    }
    
    const imageData = canvas.toDataURL('image/png')
    
    const traitNames = {}
    sortedLayers.forEach(layer => {
      const layerKey = layer.folderName.toLowerCase()
      const trait = oneOfOne.traits.get(layerKey)
      if (trait) {
        traitNames[layerKey] = trait.name.replace('.png', '')
      }
    })
    
    const name = generateNFTName(sortedLayers, nftNumber, traitNames)
    const filename = generateFilename(sortedLayers, nftNumber, traitNames)
    
    const nft = {
      number: nftNumber,
      name,
      filename,
      traits: traitNames,
      imageData,
      isOneOfOne: true
    }
    
    generatedNFTs.push(nft)
    
    metadata[nftNumber.toString()] = generateNFTMetadata(sortedLayers, config, nft, nftNumber)
  } catch (error) {
    console.error('1/1 render error:', error)
  }
}

async function generateBatch(sortedLayers, config, assignments, start, end, numberOffset) {
  for (let i = start; i < end; i++) {
    const assignment = assignments[i]
    const nftNumber = assignment.number
    
    const imageData = await renderNFT(sortedLayers, assignment.indices)
    
    const name = generateNFTName(sortedLayers, nftNumber, assignment.traits)
    const filename = generateFilename(sortedLayers, nftNumber, assignment.traits)
    
    const nft = {
      number: nftNumber,
      name,
      filename,
      traits: assignment.traits,
      imageData,
      isOneOfOne: false
    }
    
    generatedNFTs.push(nft)
    
    metadata[nftNumber.toString()] = generateNFTMetadata(sortedLayers, config, nft, nftNumber)
  }
}

async function renderNFT(sortedLayers, indices) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  
  const visibleLayers = sortedLayers.filter(layer => !layer.hide)
  
  if (visibleLayers.length === 0) {
    return null
  }
  
  try {
    const baseLayer = visibleLayers[0]
    const baseFileIndex = indices[baseLayer.id]
    const baseFile = baseLayer.files[baseFileIndex]
    const baseImage = await loadImage(baseFile)
    
    canvas.width = baseImage.width
    canvas.height = baseImage.height
    
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    for (let i = visibleLayers.length - 1; i >= 0; i--) {
      const layer = visibleLayers[i]
      const fileIndex = indices[layer.id]
      const file = layer.files[fileIndex]
      const image = await loadImage(file)
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    }
    
    return canvas.toDataURL('image/png')
  } catch (error) {
    console.error('NFT render error:', error)
    return null
  }
}

function generateNFTName(sortedLayers, nftNumber, traits) {
  const namedLayers = sortedLayers.filter(layer => layer.includeName)
  
  if (namedLayers.length === 0) {
    return nftNumber.toString()
  }
  
  const nameParts = []
  namedLayers.forEach(layer => {
    const layerKey = layer.folderName.toLowerCase()
    const traitValue = typeof traits[layer.id] !== 'undefined' ? traits[layer.id] : traits[layerKey]
    if (traitValue) {
      nameParts.push(traitValue.replace(/^\d+#/, ''))
    }
  })
  
  return nameParts.length > 0 ? nameParts.join(' ') : nftNumber.toString()
}

function generateFilename(sortedLayers, nftNumber, traits) {
  const namedLayers = sortedLayers.filter(layer => layer.includeName)
  
  if (namedLayers.length === 0) {
    return `${nftNumber}.png`
  }
  
  const nameParts = []
  namedLayers.forEach(layer => {
    const layerKey = layer.folderName.toLowerCase()
    const traitValue = typeof traits[layer.id] !== 'undefined' ? traits[layer.id] : traits[layerKey]
    if (traitValue) {
      nameParts.push(traitValue.replace(/^\d+#/, ''))
    }
  })
  
  return nameParts.length > 0 ? `${nftNumber}-${nameParts.join(' ')}.png` : `${nftNumber}.png`
}

function generateNFTMetadata(sortedLayers, config, nft, nftNumber) {
  const nftMeta = {}
  
  if (config.projectName) {
    nftMeta.project = config.projectName
  }
  nftMeta.collection = config.collectionName
  nftMeta.policyId = "PLACEHOLDER_POLICY_ID"
  nftMeta.edition = `${nftNumber}/${config.totalSupply}`
  nftMeta.name = nft.name
  nftMeta.description = config.description
  
  sortedLayers.forEach(layer => {
    const traitKey = layer.folderName.toLowerCase()
    const traitValue = typeof nft.traits[layer.id] !== 'undefined' ? nft.traits[layer.id] : nft.traits[traitKey]
    if (traitValue) {
      nftMeta[traitKey] = traitValue
    }
  })
  
  nftMeta.creator = config.creatorName
  
  if (config.twitter) nftMeta.twitter = config.twitter
  if (config.discord) nftMeta.discord = config.discord
  if (config.website) nftMeta.website = config.website
  
  if (config.additionalSocials) {
    Object.entries(config.additionalSocials).forEach(([key, value]) => {
      if (value) nftMeta[key] = value
    })
  }
  
  nftMeta.mediaType = "image/png"
  nftMeta.image = "ipfs://PLACEHOLDER"
  nftMeta.royalty_address = config.royaltyAddress
  nftMeta.royalty_percentage = config.royaltyPercentage
  
  return nftMeta
}

function parseRarityNumber(filename) {
  const match = filename.match(/^(\d+)#/)
  return match ? parseInt(match[1]) : null
}

function getRarityTier(rarityNumber, totalSupply) {
  if (rarityNumber === null) return 'common'
  
  const scale = totalSupply / 1000
  
  if (rarityNumber <= 15 * scale) return 'mythical'
  if (rarityNumber <= 55 * scale) return 'legendary'
  if (rarityNumber <= 130 * scale) return 'epic'
  if (rarityNumber <= 275 * scale) return 'rare'
  if (rarityNumber <= 550 * scale) return 'uncommon'
  return 'common'
}

function selectWeightedRandom(layer) {
  const totalSupply = appState.get('totalSupply') || 1000
  const roll = Math.floor(Math.random() * 1000) + 1
  
  const scale = totalSupply / 1000
  
  let targetTier
  if (roll <= 15) targetTier = 'mythical'
  else if (roll <= 55) targetTier = 'legendary'
  else if (roll <= 130) targetTier = 'epic'
  else if (roll <= 275) targetTier = 'rare'
  else if (roll <= 550) targetTier = 'uncommon'
  else targetTier = 'common'
  
  const tierFiles = []
  const unnumberedFiles = []
  
  layer.files.forEach((file, index) => {
    const rarityNumber = parseRarityNumber(file.name)
    
    if (rarityNumber === null) {
      unnumberedFiles.push(index)
    } else {
      const fileTier = getRarityTier(rarityNumber, totalSupply)
      if (fileTier === targetTier) {
        tierFiles.push(index)
      }
    }
  })
  
  if (targetTier === 'common' && unnumberedFiles.length > 0) {
    tierFiles.push(...unnumberedFiles)
  }
  
  if (tierFiles.length === 0) {
    return Math.floor(Math.random() * layer.files.length)
  }
  
  return tierFiles[Math.floor(Math.random() * tierFiles.length)]
}

function generateRarityReport(sortedLayers, config, assignments, oneOfOneCount) {
  const totalSupply = config.totalSupply
  
  const traitCounts = new Map()
  
  sortedLayers.forEach(layer => {
    const layerKey = layer.folderName.toLowerCase()
    traitCounts.set(layerKey, new Map())
  })
  
  generatedNFTs.forEach(nft => {
    sortedLayers.forEach(layer => {
      const layerKey = layer.folderName.toLowerCase()
      const traitValue = typeof nft.traits[layer.id] !== 'undefined' ? nft.traits[layer.id] : nft.traits[layerKey]
      
      if (traitValue) {
        const counts = traitCounts.get(layerKey)
        if (!counts.has(traitValue)) {
          counts.set(traitValue, 0)
        }
        counts.set(traitValue, counts.get(traitValue) + 1)
      }
    })
  })
  
  const nftScores = generatedNFTs.map(nft => {
    let totalScore = 0
    const traitScores = {}
    
    sortedLayers.forEach(layer => {
      const layerKey = layer.folderName.toLowerCase()
      const traitValue = typeof nft.traits[layer.id] !== 'undefined' ? nft.traits[layer.id] : nft.traits[layerKey]
      
      if (traitValue) {
        const traitCount = traitCounts.get(layerKey).get(traitValue)
        const traitScore = totalSupply / traitCount
        
        totalScore += traitScore
        
        const rarityNumber = parseRarityNumber(traitValue)
        
        traitScores[layerKey] = {
          value: traitValue.replace(/^\d+#/, ''),
          rarity_number: rarityNumber,
          score: parseFloat(traitScore.toFixed(2))
        }
      }
    })
    
    return {
      token_id: nft.number,
      rarity_score: parseFloat(totalScore.toFixed(2)),
      traits: traitScores,
      isOneOfOne: nft.isOneOfOne || false
    }
  })
  
  nftScores.sort((a, b) => {
    if (a.isOneOfOne && !b.isOneOfOne) return -1
    if (!a.isOneOfOne && b.isOneOfOne) return 1
    if (a.isOneOfOne && b.isOneOfOne) return a.token_id - b.token_id
    return b.rarity_score - a.rarity_score
  })
  
  nftScores.forEach((nft, index) => {
    nft.rank = index + 1
  })
  
  const tierCounts = {
    mythical: 0,
    legendary: 0,
    epic: 0,
    rare: 0,
    uncommon: 0,
    common: 0
  }
  
  assignments.forEach(assignment => {
    sortedLayers.forEach(layer => {
      const traitValue = assignment.traits[layer.id]
      const rarityNumber = parseRarityNumber(traitValue)
      const tier = getRarityTier(rarityNumber, totalSupply)
      tierCounts[tier]++
    })
  })
  
  const distribution = {}
  Object.entries(RARITY_TIERS).forEach(([tier, info]) => {
    const count = Math.floor(totalSupply * (info.percentage / 100))
    const scaledRange = info.range.map(n => Math.floor(n * (totalSupply / 1000)))
    
    distribution[tier] = {
      count: count,
      percentage: info.percentage,
      range: `${scaledRange[0]}-${scaledRange[1]}`
    }
  })
  
  rarityReport = {
    metadata: {
      version: "1.0",
      generated: new Date().toISOString(),
      collection_name: config.collectionName,
      total_supply: totalSupply,
      oneofone_count: oneOfOneCount,
      generator: "NFT Designer Pro"
    },
    distribution: distribution,
    rankings: nftScores
  }
}

function downloadMetadata() {
  try {
    const metadataJSON = JSON.stringify(metadata, null, 2)
    const blob = new Blob([metadataJSON], { type: 'application/json' })
    triggerDownload(blob, 'metadata.json')
  } catch (error) {
    alert('Error downloading metadata: ' + error.message)
  }
}

async function downloadImages() {
  try {
    const zip = new JSZip()
    generatedNFTs.forEach(nft => {
      const base64Data = nft.imageData.split(',')[1]
      zip.file(nft.filename, base64Data, { base64: true })
    })
    const blob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    })
    triggerDownload(blob, 'images.zip')
  } catch (error) {
    alert('Error downloading images: ' + error.message)
  }
}

function downloadRarityReport() {
  try {
    const reportJSON = JSON.stringify(rarityReport, null, 2)
    const blob = new Blob([reportJSON], { type: 'application/json' })
    triggerDownload(blob, 'rarity-report.json')
  } catch (error) {
    alert('Error downloading rarity report: ' + error.message)
  }
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 100)
}

function handleRegenerate() {
  const config = appState.get('config')
  if (config) {
    document.getElementById('generating-status').style.display = 'block'
    document.getElementById('complete-status').style.display = 'none'
    document.getElementById('progress-bar').style.width = '0%'
    document.getElementById('progress-text').textContent = '0%'
    setTimeout(async () => {
      const startTime = Date.now()
      await generateCollection(config)
      const endTime = Date.now()
      const totalSeconds = Math.floor((endTime - startTime) / 1000)
      const minutes = Math.floor(totalSeconds / 60)
      const seconds = totalSeconds % 60
      document.getElementById('generating-status').style.display = 'none'
      document.getElementById('complete-status').style.display = 'block'
      document.getElementById('generation-stats').textContent = `Generated ${config.totalSupply.toLocaleString()} unique NFTs\nTime: ${minutes} minutes ${seconds} seconds`
    }, 100)
  }
}

function resetApp() {
  layers.clear()
  additionalSocials.clear()
  oneOfOnes.clear()
  generatedNFTs = []
  metadata = {}
  rarityReport = {}
  layerCounter = 0
  appState.set('oneOfOneEnabled', false)
  appState.set('oneOfOneCount', 0)
  renderLayers()
  updateCanvasPreview()
  updateMetadataPreview()
  document.getElementById('config-form').reset()
  document.getElementById('additional-social-fields').innerHTML = ''
  document.getElementById('enable-oneofone').checked = false
  document.getElementById('oneofone-count-container').style.display = 'none'
  document.getElementById('generating-status').style.display = 'block'
  document.getElementById('complete-status').style.display = 'none'
}

document.addEventListener('DOMContentLoaded', init)
