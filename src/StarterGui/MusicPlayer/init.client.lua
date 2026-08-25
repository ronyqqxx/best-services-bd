--[[
	MusicPlayer (LocalScript)
	Parent this LocalScript under StarterGui. Keep the Playlist ModuleScript
	as a child of this script.

	Controls:
		Play / Pause, Next, Previous
		Song ends → automatically plays the next track (wraps to the first)
		PC: Space toggles play/pause, Left/Right arrows skip tracks
		Mobile: large tap targets and extra bottom padding for thumbs
]]

local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")
local GuiService = game:GetService("GuiService")
local ContentProvider = game:GetService("ContentProvider")
local RunService = game:GetService("RunService")

local playlist = require(script:WaitForChild("Playlist"))

local player = Players.LocalPlayer
local playerGui = player:WaitForChild("PlayerGui")

local ACCENT = Color3.fromRGB(88, 196, 255)
local PANEL = Color3.fromRGB(18, 20, 28)
local PANEL_INNER = Color3.fromRGB(28, 32, 44)
local TEXT = Color3.fromRGB(240, 244, 250)
local MUTED = Color3.fromRGB(160, 170, 186)
local DANGER = Color3.fromRGB(255, 120, 120)

local DESIGN_WIDTH = 420
local DESIGN_HEIGHT = 188

local currentIndex = 1
local isPlaying = false
local isChangingTrack = false
local playGeneration = 0

local function formatAssetId(id)
	return "rbxassetid://" .. tostring(id)
end

local function wrapIndex(index)
	local count = #playlist
	if count == 0 then
		return 1
	end
	return ((index - 1) % count) + 1
end

local function currentSong()
	return playlist[currentIndex]
end

local screenGui = Instance.new("ScreenGui")
screenGui.Name = "MusicPlayerGui"
screenGui.ResetOnSpawn = false
screenGui.IgnoreGuiInset = true
screenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
screenGui.DisplayOrder = 100
screenGui.Parent = playerGui

local uiScale = Instance.new("UIScale")
uiScale.Parent = screenGui

local panel = Instance.new("Frame")
panel.Name = "PlayerPanel"
panel.AnchorPoint = Vector2.new(0.5, 1)
panel.Position = UDim2.new(0.5, 0, 1, -24)
panel.Size = UDim2.fromOffset(DESIGN_WIDTH, DESIGN_HEIGHT)
panel.BackgroundColor3 = PANEL
panel.BorderSizePixel = 0
panel.Parent = screenGui

local panelCorner = Instance.new("UICorner")
panelCorner.CornerRadius = UDim.new(0, 18)
panelCorner.Parent = panel

local panelStroke = Instance.new("UIStroke")
panelStroke.Color = Color3.fromRGB(70, 84, 110)
panelStroke.Thickness = 1
panelStroke.Transparency = 0.35
panelStroke.Parent = panel

local panelPadding = Instance.new("UIPadding")
panelPadding.PaddingTop = UDim.new(0, 16)
panelPadding.PaddingBottom = UDim.new(0, 16)
panelPadding.PaddingLeft = UDim.new(0, 18)
panelPadding.PaddingRight = UDim.new(0, 18)
panelPadding.Parent = panel

local layout = Instance.new("UIListLayout")
layout.FillDirection = Enum.FillDirection.Vertical
layout.HorizontalAlignment = Enum.HorizontalAlignment.Center
layout.VerticalAlignment = Enum.VerticalAlignment.Top
layout.Padding = UDim.new(0, 10)
layout.SortOrder = Enum.SortOrder.LayoutOrder
layout.Parent = panel

local header = Instance.new("TextLabel")
header.Name = "Header"
header.BackgroundTransparency = 1
header.Size = UDim2.new(1, 0, 0, 16)
header.Font = Enum.Font.GothamMedium
header.TextSize = 12
header.TextColor3 = MUTED
header.TextXAlignment = Enum.TextXAlignment.Left
header.Text = "NOW PLAYING"
header.LayoutOrder = 1
header.Parent = panel

local songNameLabel = Instance.new("TextLabel")
songNameLabel.Name = "SongName"
songNameLabel.BackgroundTransparency = 1
songNameLabel.Size = UDim2.new(1, 0, 0, 28)
songNameLabel.Font = Enum.Font.GothamBold
songNameLabel.TextSize = 20
songNameLabel.TextColor3 = TEXT
songNameLabel.TextXAlignment = Enum.TextXAlignment.Left
songNameLabel.TextTruncate = Enum.TextTruncate.AtEnd
songNameLabel.Text = "No songs in playlist"
songNameLabel.LayoutOrder = 2
songNameLabel.Parent = panel

local trackMeta = Instance.new("TextLabel")
trackMeta.Name = "TrackMeta"
trackMeta.BackgroundTransparency = 1
trackMeta.Size = UDim2.new(1, 0, 0, 16)
trackMeta.Font = Enum.Font.Gotham
trackMeta.TextSize = 13
trackMeta.TextColor3 = MUTED
trackMeta.TextXAlignment = Enum.TextXAlignment.Left
trackMeta.Text = ""
trackMeta.LayoutOrder = 3
trackMeta.Parent = panel

local progressBack = Instance.new("Frame")
progressBack.Name = "ProgressBack"
progressBack.BackgroundColor3 = PANEL_INNER
progressBack.BorderSizePixel = 0
progressBack.Size = UDim2.new(1, 0, 0, 6)
progressBack.LayoutOrder = 4
progressBack.Parent = panel

local progressBackCorner = Instance.new("UICorner")
progressBackCorner.CornerRadius = UDim.new(1, 0)
progressBackCorner.Parent = progressBack

local progressFill = Instance.new("Frame")
progressFill.Name = "ProgressFill"
progressFill.BackgroundColor3 = ACCENT
progressFill.BorderSizePixel = 0
progressFill.Size = UDim2.new(0, 0, 1, 0)
progressFill.Parent = progressBack

local progressFillCorner = Instance.new("UICorner")
progressFillCorner.CornerRadius = UDim.new(1, 0)
progressFillCorner.Parent = progressFill

local controls = Instance.new("Frame")
controls.Name = "Controls"
controls.BackgroundTransparency = 1
controls.Size = UDim2.new(1, 0, 0, 56)
controls.LayoutOrder = 5
controls.Parent = panel

local controlsLayout = Instance.new("UIListLayout")
controlsLayout.FillDirection = Enum.FillDirection.Horizontal
controlsLayout.HorizontalAlignment = Enum.HorizontalAlignment.Center
controlsLayout.VerticalAlignment = Enum.VerticalAlignment.Center
controlsLayout.Padding = UDim.new(0, 12)
controlsLayout.Parent = controls

local function makeButton(name, text, size, isPrimary)
	local button = Instance.new("TextButton")
	button.Name = name
	button.AutoButtonColor = false
	button.Text = text
	button.Font = Enum.Font.GothamBold
	button.TextSize = isPrimary and 22 or 18
	button.TextColor3 = isPrimary and PANEL or TEXT
	button.Size = UDim2.fromOffset(size, size)
	button.BackgroundColor3 = isPrimary and ACCENT or PANEL_INNER
	button.BorderSizePixel = 0
	button.Parent = controls

	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(1, 0)
	corner.Parent = button

	if not isPrimary then
		local stroke = Instance.new("UIStroke")
		stroke.Color = Color3.fromRGB(70, 84, 110)
		stroke.Thickness = 1
		stroke.Transparency = 0.4
		stroke.Parent = button
	end

	button.MouseEnter:Connect(function()
		button.BackgroundColor3 = isPrimary and Color3.fromRGB(130, 214, 255) or Color3.fromRGB(40, 46, 62)
	end)

	button.MouseLeave:Connect(function()
		button.BackgroundColor3 = isPrimary and ACCENT or PANEL_INNER
	end)

	return button
end

local previousButton = makeButton("PreviousButton", "⏮", 48, false)
local playPauseButton = makeButton("PlayPauseButton", "▶", 56, true)
local nextButton = makeButton("NextButton", "⏭", 48, false)

local sound = Instance.new("Sound")
sound.Name = "MusicPlayerSound"
sound.Looped = false
sound.Volume = 0.6
sound.Parent = screenGui

local function setPlayPauseVisual()
	if isPlaying then
		playPauseButton.Text = "❚❚"
		playPauseButton.TextSize = 20
	else
		playPauseButton.Text = "▶"
		playPauseButton.TextSize = 22
	end
end

local function updateLabels(statusText)
	local song = currentSong()
	if not song then
		songNameLabel.Text = "No songs in playlist"
		songNameLabel.TextColor3 = DANGER
		trackMeta.Text = "Add tracks in the Playlist ModuleScript"
		return
	end

	songNameLabel.TextColor3 = TEXT
	songNameLabel.Text = song.Name
	local status = statusText or (isPlaying and "Playing" or "Paused")
	trackMeta.Text = string.format("%s  ·  Track %d of %d", status, currentIndex, #playlist)
end

local function applyResponsiveLayout()
	local camera = workspace.CurrentCamera
	if not camera then
		return
	end

	local viewport = camera.ViewportSize
	local isMobile = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
	local isPortrait = viewport.Y > viewport.X
	local inset = GuiService:GetGuiInset()
	local bottomSafe = math.max(12, inset.Y > 0 and 8 or 12)

	local widthScale = viewport.X / 1280
	local heightScale = viewport.Y / 720
	local scale = math.clamp(math.min(widthScale, heightScale), 0.62, 1.15)

	if isMobile then
		if isPortrait then
			scale = math.clamp(viewport.X / 430, 0.78, 1.2)
			panel.Size = UDim2.fromOffset(math.min(DESIGN_WIDTH, 400), DESIGN_HEIGHT + 8)
			panel.Position = UDim2.new(0.5, 0, 1, -(18 + bottomSafe))
		else
			scale = math.clamp(viewport.Y / 420, 0.7, 1.05)
			panel.Position = UDim2.new(0.5, 0, 1, -(14 + bottomSafe))
		end

		previousButton.Size = UDim2.fromOffset(52, 52)
		playPauseButton.Size = UDim2.fromOffset(60, 60)
		nextButton.Size = UDim2.fromOffset(52, 52)
	else
		panel.Size = UDim2.fromOffset(DESIGN_WIDTH, DESIGN_HEIGHT)
		panel.Position = UDim2.new(0.5, 0, 1, -24)
		previousButton.Size = UDim2.fromOffset(48, 48)
		playPauseButton.Size = UDim2.fromOffset(56, 56)
		nextButton.Size = UDim2.fromOffset(48, 48)
	end

	local maxWidth = math.max(280, viewport.X - 24)
	if DESIGN_WIDTH * scale > maxWidth then
		scale = maxWidth / DESIGN_WIDTH
	end

	uiScale.Scale = scale
end

local function loadTrack(index, shouldPlay)
	if #playlist == 0 then
		isPlaying = false
		sound:Stop()
		updateLabels()
		setPlayPauseVisual()
		return
	end

	isChangingTrack = true
	playGeneration += 1
	local generation = playGeneration

	currentIndex = wrapIndex(index)
	local song = currentSong()

	sound:Stop()
	progressFill.Size = UDim2.new(0, 0, 1, 0)
	sound.SoundId = formatAssetId(song.Id)
	updateLabels(shouldPlay and "Loading" or "Ready")

	task.spawn(function()
		local ok, err = pcall(function()
			ContentProvider:PreloadAsync({ sound })
		end)

		if generation ~= playGeneration then
			return
		end

		if not ok then
			warn("[MusicPlayer] Failed to preload", song.Name, err)
			updateLabels("Failed to load")
			songNameLabel.TextColor3 = DANGER
			isChangingTrack = false
			if shouldPlay and #playlist > 1 then
				loadTrack(currentIndex + 1, true)
			end
			return
		end

		if not sound.IsLoaded then
			local loaded = false
			local connection
			connection = sound.Loaded:Connect(function()
				loaded = true
			end)
			local timeout = 8
			while not loaded and timeout > 0 and generation == playGeneration do
				timeout -= task.wait()
			end
			if connection then
				connection:Disconnect()
			end
		end

		if generation ~= playGeneration then
			return
		end

		isChangingTrack = false

		if shouldPlay then
			sound:Play()
			isPlaying = true
			updateLabels("Playing")
		else
			isPlaying = false
			updateLabels("Ready")
		end

		setPlayPauseVisual()
	end)
end

local function playCurrent()
	if #playlist == 0 then
		return
	end

	local song = currentSong()
	local expectedId = formatAssetId(song.Id)
	if sound.SoundId ~= expectedId then
		loadTrack(currentIndex, true)
		return
	end

	sound:Play()
	isPlaying = true
	setPlayPauseVisual()
	updateLabels("Playing")
end

local function pauseCurrent()
	sound:Pause()
	isPlaying = false
	setPlayPauseVisual()
	updateLabels("Paused")
end

local function togglePlayPause()
	if #playlist == 0 then
		return
	end

	if isPlaying then
		pauseCurrent()
	else
		playCurrent()
	end
end

local function nextTrack()
	if #playlist == 0 then
		return
	end
	loadTrack(currentIndex + 1, true)
end

local function previousTrack()
	if #playlist == 0 then
		return
	end

	if sound.TimePosition > 2 then
		sound.TimePosition = 0
		if not isPlaying then
			playCurrent()
		end
		return
	end

	loadTrack(currentIndex - 1, true)
end

playPauseButton.Activated:Connect(togglePlayPause)
nextButton.Activated:Connect(nextTrack)
previousButton.Activated:Connect(previousTrack)

sound.Ended:Connect(function()
	if isChangingTrack then
		return
	end
	if playGeneration == 0 then
		return
	end
	nextTrack()
end)

UserInputService.InputBegan:Connect(function(input, gameProcessed)
	if gameProcessed then
		return
	end

	if input.KeyCode == Enum.KeyCode.Space then
		togglePlayPause()
	elseif input.KeyCode == Enum.KeyCode.Right then
		nextTrack()
	elseif input.KeyCode == Enum.KeyCode.Left then
		previousTrack()
	end
end)

RunService.RenderStepped:Connect(function()
	if sound.IsPlaying and sound.TimeLength > 0 then
		local alpha = math.clamp(sound.TimePosition / sound.TimeLength, 0, 1)
		progressFill.Size = UDim2.new(alpha, 0, 1, 0)
	end
end)

local viewportConnection

local function bindViewport()
	if viewportConnection then
		viewportConnection:Disconnect()
		viewportConnection = nil
	end

	local camera = workspace.CurrentCamera
	if not camera then
		return
	end

	viewportConnection = camera:GetPropertyChangedSignal("ViewportSize"):Connect(applyResponsiveLayout)
	applyResponsiveLayout()
end

workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(bindViewport)
bindViewport()
UserInputService:GetPropertyChangedSignal("TouchEnabled"):Connect(applyResponsiveLayout)

if #playlist == 0 then
	updateLabels()
	setPlayPauseVisual()
	warn("[MusicPlayer] Playlist is empty. Add songs in the Playlist ModuleScript.")
else
	loadTrack(1, false)
end
