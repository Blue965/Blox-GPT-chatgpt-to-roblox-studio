local HttpService = game:GetService("HttpService")
local RunService = game:GetService("RunService")
local ScriptEditorService = game:GetService("ScriptEditorService")
local ServerScriptService = game:GetService("ServerScriptService")
local ServerStorage = game:GetService("ServerStorage")

local BRIDGE_URL = "http://127.0.0.1:3000"
local POLL_INTERVAL = 2
local shuttingDown = false
local currentItem = nil
local insertedItemId = nil
local isBusy = false

local toolbar = plugin:CreateToolbar("Blox-GPT")
local toggleButton = toolbar:CreateButton(
	"ChatGPTBridgeToggle",
	"Afficher ou masquer la file de code ChatGPT",
	""
)

local widgetInfo = DockWidgetPluginGuiInfo.new(
	Enum.InitialDockState.Right,
	false,
	false,
	460,
	380,
	320,
	260
)
local widget = plugin:CreateDockWidgetPluginGuiAsync("ChatGPTBridgeWidget", widgetInfo)
widget.Title = "ChatGPT → Roblox Studio"

local frame = Instance.new("Frame")
frame.Name = "Root"
frame.Size = UDim2.fromScale(1, 1)
frame.BackgroundColor3 = Color3.fromRGB(30, 34, 42)
frame.BorderSizePixel = 0
frame.Parent = widget

local statusLabel = Instance.new("TextLabel")
statusLabel.Name = "Status"
statusLabel.Position = UDim2.new(0, 10, 0, 10)
statusLabel.Size = UDim2.new(1, -20, 0, 30)
statusLabel.BackgroundTransparency = 1
statusLabel.Font = Enum.Font.SourceSans
statusLabel.Text = "Connexion au pont local..."
statusLabel.TextColor3 = Color3.fromRGB(220, 220, 220)
statusLabel.TextSize = 16
statusLabel.TextXAlignment = Enum.TextXAlignment.Left
statusLabel.Parent = frame

local preview = Instance.new("TextBox")
preview.Name = "CodePreview"
preview.Position = UDim2.new(0, 10, 0, 46)
preview.Size = UDim2.new(1, -20, 1, -106)
preview.BackgroundColor3 = Color3.fromRGB(20, 23, 29)
preview.BorderSizePixel = 0
preview.ClearTextOnFocus = false
preview.Font = Enum.Font.Code
preview.MultiLine = true
preview.Text = ""
preview.TextColor3 = Color3.fromRGB(230, 230, 230)
preview.TextEditable = false
preview.TextSize = 14
preview.TextXAlignment = Enum.TextXAlignment.Left
preview.TextYAlignment = Enum.TextYAlignment.Top
preview.TextWrapped = false
preview.Parent = frame

local function makeButton(name, text, position, size, color)
	local button = Instance.new("TextButton")
	button.Name = name
	button.Position = position
	button.Size = size
	button.BackgroundColor3 = color
	button.BorderSizePixel = 0
	button.Font = Enum.Font.SourceSansBold
	button.Text = text
	button.TextColor3 = Color3.new(1, 1, 1)
	button.TextSize = 16
	button.Parent = frame
	return button
end

local importButton = makeButton(
	"Import",
	"Insérer dans ServerScriptService",
	UDim2.new(0, 10, 1, -50),
	UDim2.new(0.68, -14, 0, 38),
	Color3.fromRGB(14, 116, 144)
)
local ignoreButton = makeButton(
	"Ignore",
	"Ignorer",
	UDim2.new(0.68, 2, 1, -50),
	UDim2.new(0.32, -12, 0, 38),
	Color3.fromRGB(75, 85, 99)
)
importButton.Active = false
ignoreButton.Active = false

local function setStatus(message, color)
	statusLabel.Text = message
	if color then
		statusLabel.TextColor3 = color
	end
end

local function resetPendingItem(message)
	currentItem = nil
	insertedItemId = nil
	preview.Text = ""
	importButton.Text = "Insérer dans ServerScriptService"
	importButton.Active = false
	ignoreButton.Active = false
	setStatus(message or "Pont connecté. En attente de code.", Color3.fromRGB(134, 239, 172))
end

local function acknowledge(id)
	local body = HttpService:JSONEncode({ id = id })
	HttpService:PostAsync(
		BRIDGE_URL .. "/ack",
		body,
		Enum.HttpContentType.ApplicationJson,
		false
	)
end

local function handleItem(item)
	if type(item.id) ~= "string" or type(item.code) ~= "string" then
		return
	end

	if currentItem and currentItem.id == item.id then
		return
	end

	currentItem = item
	insertedItemId = nil
	preview.Text = item.code
	importButton.Text = "Insérer dans ServerScriptService"
	importButton.Active = true
	ignoreButton.Active = true
	setStatus("Code reçu. Vérifie-le avant de l’insérer.", Color3.fromRGB(250, 204, 21))
end

importButton.Activated:Connect(function()
	if isBusy or not currentItem then
		return
	end

	if RunService:IsRunning() then
		setStatus("Arrête le test Studio avant d’insérer le script.", Color3.fromRGB(248, 113, 113))
		return
	end

	isBusy = true
	importButton.Active = false

	if insertedItemId == currentItem.id then
		local ok, err = pcall(acknowledge, currentItem.id)
		isBusy = false
		if ok then
			resetPendingItem("Script déjà inséré et file acquittée.")
		else
			importButton.Active = true
			setStatus("Script déjà inséré. Réessaie l’acquittement : " .. tostring(err), Color3.fromRGB(248, 113, 113))
		end
		return
	end

	local item = currentItem
	local createdScript
	local ok, err = pcall(function()
		createdScript = Instance.new("Script")
		createdScript.Name = "ChatGPTGenerated_" .. string.sub(item.id, 1, 8)
		createdScript.Parent = ServerStorage

		ScriptEditorService:UpdateSourceAsync(createdScript, function()
			return item.code
		end)

		createdScript.Parent = ServerScriptService
	end)

	if not ok then
		if createdScript then
			createdScript:Destroy()
		end
		isBusy = false
		importButton.Active = true
		setStatus("Insertion échouée : " .. tostring(err), Color3.fromRGB(248, 113, 113))
		return
	end

	insertedItemId = item.id
	local acknowledged, ackError = pcall(acknowledge, item.id)
	isBusy = false

	if acknowledged then
		resetPendingItem("Script inséré. Lance ton test depuis Studio quand tu es prêt.")
	else
		importButton.Text = "Réessayer l’acquittement"
		importButton.Active = true
		ignoreButton.Active = false
		setStatus("Script inséré, mais le pont n’a pas confirmé : " .. tostring(ackError), Color3.fromRGB(248, 113, 113))
	end
end)

ignoreButton.Activated:Connect(function()
	if isBusy or not currentItem or insertedItemId == currentItem.id then
		return
	end

	isBusy = true
	ignoreButton.Active = false
	local ok, err = pcall(acknowledge, currentItem.id)
	isBusy = false

	if ok then
		resetPendingItem("Bloc ignoré. En attente de code.")
	else
		ignoreButton.Active = true
		setStatus("Impossible de vider la file : " .. tostring(err), Color3.fromRGB(248, 113, 113))
	end
end)

toggleButton.Click:Connect(function()
	widget.Enabled = not widget.Enabled
end)

plugin.Unloading:Connect(function()
	shuttingDown = true
end)

task.spawn(function()
	while not shuttingDown do
		local ok, response = pcall(function()
			return HttpService:GetAsync(BRIDGE_URL .. "/get", true)
		end)

		if ok then
			local decodedOk, item = pcall(function()
				return HttpService:JSONDecode(response)
			end)

			if decodedOk and item.id then
				handleItem(item)
			elseif not currentItem then
				setStatus("Pont connecté. En attente de code.", Color3.fromRGB(134, 239, 172))
			end
		elseif not currentItem then
			setStatus("Pont hors ligne. Lance start-bridge.bat.", Color3.fromRGB(248, 113, 113))
		end

		task.wait(POLL_INTERVAL)
	end
end)
