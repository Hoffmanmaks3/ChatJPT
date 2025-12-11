class RandomChatbot {
    constructor() {
        this.responses = [];
        this.isAdminMode = false;
        this.adminAuthenticated = false;
        this.pendingClearCommand = null;
        this.commandHistory = [];
        this.activityLog = [];
        this.debugMode = false;
        this.sessionStart = Date.now();
        this.panelMode = false;
        this.panelAuthenticated = false;
        this.chatBox = document.getElementById('chatBox');
        this.userInput = document.getElementById('userInput');
        this.sendButton = document.getElementById('sendButton');
        
        this.initializeEventListeners();
        this.updateTimestamp();
        this.loadResponses();
    }
    
    async loadResponses() {
        try {
            // First try to load from localStorage (user's custom responses)
            const saved = localStorage.getItem('gemijaci_responses');
            if (saved) {
                const data = JSON.parse(saved);
                this.responses = data.responses || [];
                return;
            }
            
            // Fallback to loading default responses from JSON file
            const response = await fetch('./responses.json');
            const data = await response.json();
            this.responses = data.responses || [];
        } catch (error) {
            console.error('Error loading responses:', error);
            // Final fallback to hardcoded responses
            this.responses = ["Put the warm up up awaaaaay!", "Do your Math Big idea!", "Check your answer!", "Homework up exact page!", "Good job; Good job."];
        }
    }
    
    async saveResponses() {
        try {
            // Save to localStorage for persistence across sessions
            const data = {
                responses: this.responses,
                lastUpdated: new Date().toISOString()
            };
            localStorage.setItem('gemijaci_responses', JSON.stringify(data));
            
            // Also save to a global endpoint if available (for cross-device sync)
            try {
                await fetch('/api/save-responses', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
            } catch (apiError) {
                // API not available, localStorage is sufficient
            }
            
            return true;
        } catch (error) {
            console.error('Error saving responses:', error);
            return false;
        }
    }
    
    initializeEventListeners() {
        this.sendButton.addEventListener('click', () => this.sendMessage());
        this.userInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });
        
        this.userInput.addEventListener('input', () => {
            this.sendButton.disabled = this.userInput.value.trim() === '';
        });
    }
    
    sendMessage() {
        const message = this.userInput.value.trim();
        if (message === '') return;
        
        // Check for admin mode trigger
        if (message.toLowerCase() === 'admin') {
            this.addMessage(message, 'user');
            this.userInput.value = '';
            this.sendButton.disabled = true;
            this.activateAdminMode();
            return;
        }
        
        // Check for admin authentication
        if (this.isAdminMode && !this.adminAuthenticated) {
            // Mask password if it's all numbers, otherwise show as typed
            const maskedMessage = /^\d+$/.test(message) ? '*'.repeat(message.length) : message;
            this.addMessage(maskedMessage, 'user');
            this.userInput.value = '';
            this.sendButton.disabled = true;
            if (message === '0203') {
                this.authenticateAdmin();
            } else {
                this.handleAdminWrongPassword();
            }
            return;
        }
        
        // Check for panel mode trigger
        if (message.toLowerCase() === 'panel') {
            this.addMessage(message, 'user');
            this.userInput.value = '';
            this.sendButton.disabled = true;
            this.activatePanelMode();
            return;
        }
        
        // Check for panel authentication
        if (this.panelMode && !this.panelAuthenticated) {
            // Mask password if it's all numbers, otherwise show as typed
            const maskedMessage = /^\d+$/.test(message) ? '*'.repeat(message.length) : message;
            this.addMessage(maskedMessage, 'user');
            this.userInput.value = '';
            this.sendButton.disabled = true;
            if (message === '0203') {
                this.authenticatePanel();
            } else {
                this.handlePanelWrongPassword();
            }
            return;
        }
        
        // Check for admin terminal commands
        if (this.isAdminMode && this.adminAuthenticated) {
            this.addMessage(message, 'user');
            this.userInput.value = '';
            this.sendButton.disabled = true;
            this.handleAdminCommand(message);
            return;
        }
        
        // Add user message
        this.addMessage(message, 'user');
        this.userInput.value = '';
        this.sendButton.disabled = true;
        
        // Show typing indicator and respond after delay
        this.showTypingIndicator();
        setTimeout(() => {
            this.hideTypingIndicator();
            this.respondWithRandomMessage();
        }, 1000 + Math.random() * 1500); // Random delay between 1-2.5 seconds
    }
    
    addMessage(content, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        messageContent.textContent = content;
        
        const timestamp = document.createElement('div');
        timestamp.className = 'timestamp';
        timestamp.textContent = this.getCurrentTime();
        
        messageDiv.appendChild(messageContent);
        messageDiv.appendChild(timestamp);
        
        this.chatBox.appendChild(messageDiv);
        this.scrollToBottom();
    }
    
    respondWithRandomMessage() {
        if (this.responses.length === 0) {
            this.addMessage("No responses available.", 'bot');
            return;
        }
        const randomIndex = Math.floor(Math.random() * this.responses.length);
        const randomResponse = this.responses[randomIndex];
        this.addMessage(randomResponse, 'bot');
    }
    
    showTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot-message';
        typingDiv.id = 'typing-indicator';
        
        const typingContent = document.createElement('div');
        typingContent.className = 'message-content typing-indicator';
        
        for (let i = 0; i < 3; i++) {
            const dot = document.createElement('div');
            dot.className = 'typing-dot';
            typingContent.appendChild(dot);
        }
        
        typingDiv.appendChild(typingContent);
        this.chatBox.appendChild(typingDiv);
        this.scrollToBottom();
    }
    
    hideTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }
    
    getCurrentTime() {
        const now = new Date();
        return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    
    updateTimestamp() {
        const initialTimestamp = this.chatBox.querySelector('.timestamp');
        if (initialTimestamp) {
            initialTimestamp.textContent = this.getCurrentTime();
        }
    }
    
    scrollToBottom() {
        this.chatBox.scrollTop = this.chatBox.scrollHeight;
    }
    
    activateAdminMode() {
        this.isAdminMode = true;
        this.adminAuthenticated = false;
        // No message shown - stealth mode until password entered
    }
    
    authenticateAdmin() {
        this.adminAuthenticated = true;
        document.body.classList.add('admin-mode');
        setTimeout(() => {
            this.addMessage("🔧 ADMIN TERMINAL ACTIVATED 🔧\nType 'help' for commands\nType 'exit' to leave admin mode", 'bot');
        }, 500);
    }
    
    handleAdminWrongPassword() {
        const randomResponse = this.responses[Math.floor(Math.random() * this.responses.length)];
        setTimeout(() => {
            this.addMessage(randomResponse, 'bot');
        }, 1000 + Math.random() * 1500);
    }
    
    getDetailedHelp(command) {
        const helpMap = {
            'add': '➕ ADD COMMAND:\nUsage: add [text]\nExample: add Hello there!\nDescription: Adds a new regular response to the list.',
            'bulk': '➕ BULK ADD COMMAND:\nUsage: bulk add [text1|text2|text3]\nExample: bulk add Hi!|Hello!|Hey there!\nDescription: Adds multiple responses at once, separated by |',
            'remove': '➖ REMOVE COMMAND:\nUsage: remove [number]\nExample: remove 5\nDescription: Removes a response by its index number.',
            'edit': '✏️ EDIT COMMAND:\nUsage: edit [number] [new text]\nExample: edit 3 New response text\nDescription: Edits an existing response by index.',
            'search': '🔍 SEARCH COMMAND:\nUsage: search [text]\nExample: search homework\nDescription: Finds all responses containing the specified text.',
            'backup': '💾 BACKUP COMMAND:\nUsage: backup\nDescription: Creates a backup of all current responses.',
            'restore': '📥 RESTORE COMMAND:\nUsage: restore\nDescription: Restores responses from the last backup.',
            'clear': '🗑️ CLEAR COMMAND:\nUsage: clear\nDescription: Clears all regular responses (requires confirmation).',
            'export': '📤 EXPORT COMMAND:\nUsage: export\nDescription: Exports all responses as JSON that you can copy.',
            'status': '📊 STATUS COMMAND:\nUsage: status\nDescription: Shows detailed system information and statistics.',
            'panel': '🎛️ PANEL COMMAND:\nUsage: panel\nDescription: Opens GUI admin panel (requires authentication).'
        };
        
        return helpMap[command] || `❓ No detailed help available for "${command}". Type 'help' for all commands.`;
    }
    
    activatePanelMode() {
        this.panelMode = true;
        this.panelAuthenticated = false;
        // Show status-like response to hide the panel
        const totalResponses = this.responses.length;
        const storage = localStorage.getItem('chinGPT_responses') ? "Custom responses loaded" : "Default responses";
        setTimeout(() => {
            this.addMessage(`📊 SYSTEM STATUS:\n• Total Responses: ${totalResponses}\n• Storage: ${storage}\n• Session Active: ${new Date().toLocaleString()}`, 'bot');
        }, 500);
    }
    
    async authenticatePanel() {
        this.panelAuthenticated = true;
        // Get the custom URL from url_thing file
        try {
            const response = await fetch('./url_thing');
            const customUrl = await response.text();
            const adminUrl = `./${customUrl.trim()}/snvhdrrybhdvhsdghbvshnk.html`;
            
            setTimeout(() => {
                this.addMessage(`🎛️ ADMIN PANEL AUTHENTICATED\nRedirecting to secure admin interface...`, 'bot');
                setTimeout(() => {
                    window.location.href = adminUrl;
                }, 1000);
            }, 500);
        } catch (error) {
            // Fallback to default admin panel location
            setTimeout(() => {
                this.addMessage(`🎛️ ADMIN PANEL AUTHENTICATED\nRedirecting to admin interface...`, 'bot');
                setTimeout(() => {
                    window.location.href = './admin-panel/index.html';
                }, 1000);
            }, 500);
        }
    }
    
    handlePanelWrongPassword() {
        // Act like a normal command - give random response
        const randomResponse = this.responses[Math.floor(Math.random() * this.responses.length)];
        setTimeout(() => {
            this.addMessage(randomResponse, 'bot');
        }, 1000 + Math.random() * 1500);
    }
    

    

    
    closeAdminPanel() {
        this.panelMode = false;
        this.panelAuthenticated = false;
        this.addMessage("🎛️ Admin panel session ended", 'bot');
    }

    async handleAdminCommand(command) {
        const cmd = command.toLowerCase().trim();
        
        // Track command history
        this.commandHistory = this.commandHistory || [];
        this.commandHistory.push({
            command: cmd,
            time: new Date().toLocaleTimeString(),
            timestamp: Date.now()
        });
        
        // Keep only last 50 commands
        if (this.commandHistory.length > 50) {
            this.commandHistory.shift();
        }
        
        if (cmd === 'help') {
            setTimeout(() => {
                this.addMessage("ADMIN COMMANDS:\n📋 LIST & INFO:\n• list - Show current responses\n• count - Show response counts\n• status - System information\n• version - chinGPT version\n• history - Command history\n• stats - Detailed statistics\n\n➕ ADD COMMANDS:\n• add [text] - Add new response\n• bulk add [text1|text2|text3] - Add multiple responses\n• clone [number] - Clone response by index\n\n➖ REMOVE COMMANDS:\n• remove [number] - Remove response by index\n• remove last - Remove last response\n• remove duplicates - Remove duplicate responses\n• remove empty - Remove empty responses\n\n🔧 EDIT & MANAGE:\n• edit [number] [new text] - Edit response by index\n• swap [num1] [num2] - Swap two responses\n• move [from] [to] - Move response to new position\n• sort - Sort responses alphabetically\n• shuffle - Randomize response order\n\n🔍 SEARCH & FILTER:\n• search [text] - Find responses containing text\n• filter [length] - Show responses by character length\n• random - Show random response\n• longest - Show longest response\n• shortest - Show shortest response\n\n💾 BACKUP & DATA:\n• backup - Create backup of all responses\n• restore - Restore from backup\n• export - Export responses as JSON\n• import [json] - Import responses from JSON\n• merge - Merge with default responses\n\n🗑️ CLEAR & RESET:\n• clear - Clear all responses\n• reset - Reset to default responses\n• wipe - Complete data wipe\n\n🎛️ MODE & CONFIG:\n• config - Show configuration\n• debug - Toggle debug mode\n• log - Show activity log\n\n⚙️ SYSTEM & ADMIN:\n• uptime - Show session uptime\n• memory - Show memory usage\n• reload - Reload responses\n• ping - Test system response\n• help [command] - Detailed help for command\n• exit - Leave admin mode", 'bot');
            }, 500);
        } else if (cmd === 'exit') {
            this.isAdminMode = false;
            this.adminAuthenticated = false;
            this.pendingClearCommand = null;
            // Close panel if open
            if (this.panelMode) {
                this.closeAdminPanel();
            }
            document.body.classList.remove('admin-mode');
            setTimeout(() => {
                this.addMessage("Admin mode deactivated.", 'bot');
            }, 500);
        } else if (cmd === 'list') {
            setTimeout(() => {
                const responseList = this.responses.map((r, i) => `${i + 1}. ${r}`).join('\n');
                this.addMessage(`REGULAR RESPONSES:\n${responseList}`, 'bot');
            }, 500);
        } else if (cmd.startsWith('add ')) {
            const newResponse = command.substring(4).trim();
            this.responses.push(newResponse);
            try {
                const success = await this.saveResponses();
                setTimeout(() => {
                    if (success) {
                        this.addMessage(`✅ Added regular response: "${newResponse}"`, 'bot');
                    } else {
                        this.addMessage(`❌ Failed to add regular response (server error)`, 'bot');
                        this.responses.pop(); // Remove from local array if save failed
                    }
                }, 500);
            } catch (error) {
                this.responses.pop();
                setTimeout(() => {
                    this.addMessage(`❌ Failed to add response (network error)`, 'bot');
                }, 500);
            }
        } else if (cmd.startsWith('remove ')) {
            const removeCmd = command.substring(7).trim();
            const index = parseInt(removeCmd) - 1;
            if (index >= 0 && index < this.responses.length) {
                const removed = this.responses.splice(index, 1)[0];
                try {
                    const success = await this.saveResponses();
                    setTimeout(() => {
                        if (success) {
                            this.addMessage(`✅ Removed regular response: "${removed}"`, 'bot');
                        } else {
                            this.addMessage(`❌ Failed to remove regular response (server error)`, 'bot');
                            this.responses.splice(index, 0, removed); // Restore if save failed
                        }
                    }, 500);
                } catch (error) {
                    this.responses.splice(index, 0, removed);
                    setTimeout(() => {
                        this.addMessage(`❌ Failed to remove regular response (network error)`, 'bot');
                    }, 500);
                }
            } else {
                setTimeout(() => {
                    this.addMessage("❌ Invalid response index.", 'bot');
                }, 500);
            }
        } else if (cmd === 'clear') {
            this.pendingClearCommand = 'regular';
            setTimeout(() => {
                this.addMessage("⚠️ WARNING: This will delete ALL regular responses!\nType 'yes' to confirm or 'no' to cancel.", 'bot');
            }, 500);
        } else if (cmd === 'yes' && this.pendingClearCommand) {
            if (this.pendingClearCommand === 'regular') {
                const backup = [...this.responses];
                this.responses = [];
                try {
                    const success = await this.saveResponses();
                    setTimeout(() => {
                        if (success) {
                            this.addMessage("✅ All regular responses cleared.", 'bot');
                        } else {
                            this.addMessage("❌ Failed to clear regular responses (server error)", 'bot');
                            this.responses = backup; // Restore if save failed
                        }
                    }, 500);
                } catch (error) {
                    this.responses = backup;
                    setTimeout(() => {
                        this.addMessage("❌ Failed to clear regular responses (network error)", 'bot');
                    }, 500);
                }
            } else if (this.pendingClearCommand === 'reset') {
                // Reset to default responses
                this.responses = ["Put the warm up up awaaaaay!", "Do your Math Big idea!", "Check your answer!", "Homework up exact page!", "Good job; Good job."];
                try {
                    const success = await this.saveResponses();
                    setTimeout(() => {
                        if (success) {
                            this.addMessage("✅ Reset to default responses completed!", 'bot');
                        } else {
                            this.addMessage("❌ Failed to save reset (server error)", 'bot');
                        }
                    }, 500);
                } catch (error) {
                    setTimeout(() => {
                        this.addMessage("❌ Failed to reset responses (network error)", 'bot');
                    }, 500);
                }
            }
            this.pendingClearCommand = null;
        } else if (cmd === 'no' && this.pendingClearCommand) {
            setTimeout(() => {
                this.addMessage("❌ Clear operation cancelled.", 'bot');
            }, 500);
            this.pendingClearCommand = null;
        } else if (cmd === 'count') {
            setTimeout(() => {
                this.addMessage(`📊 RESPONSE COUNTS:\n• Total responses: ${this.responses.length}`, 'bot');
            }, 500);
        } else if (cmd.startsWith('bulk add ')) {
            const bulkText = command.substring(9).trim();
            const newResponses = bulkText.split('|').map(r => r.trim()).filter(r => r.length > 0);
            this.responses.push(...newResponses);
            try {
                const success = await this.saveResponses();
                setTimeout(() => {
                    if (success) {
                        this.addMessage(`✅ Added ${newResponses.length} responses:\n${newResponses.map((r, i) => `${i + 1}. ${r}`).join('\\n')}`, 'bot');
                    } else {
                        this.addMessage(`❌ Failed to save bulk responses`, 'bot');
                        this.responses.splice(-newResponses.length); // Remove added responses
                    }
                }, 500);
            } catch (error) {
                this.responses.splice(-newResponses.length);
                setTimeout(() => {
                    this.addMessage(`❌ Failed to add bulk responses (network error)`, 'bot');
                }, 500);
            }
        } else if (cmd === 'remove last') {
            if (this.responses.length > 0) {
                const removed = this.responses.pop();
                try {
                    const success = await this.saveResponses();
                    setTimeout(() => {
                        if (success) {
                            this.addMessage(`✅ Removed last response: "${removed}"`, 'bot');
                        } else {
                            this.addMessage(`❌ Failed to remove last response`, 'bot');
                            this.responses.push(removed);
                        }
                    }, 500);
                } catch (error) {
                    this.responses.push(removed);
                    setTimeout(() => {
                        this.addMessage(`❌ Failed to remove last response (network error)`, 'bot');
                    }, 500);
                }
            } else {
                setTimeout(() => {
                    this.addMessage(`❌ No regular responses to remove`, 'bot');
                }, 500);
            }
        } else if (cmd.startsWith('edit ')) {
            const editCmd = command.substring(5).trim();
            const parts = editCmd.split(' ');
                const index = parseInt(parts[0]) - 1;
                const newText = parts.slice(1).join(' ');
                if (index >= 0 && index < this.responses.length && newText.length > 0) {
                    const oldText = this.responses[index];
                    this.responses[index] = newText;
                    try {
                        const success = await this.saveResponses();
                        setTimeout(() => {
                            if (success) {
                                this.addMessage(`✅ Edited response ${index + 1}:\nOld: "${oldText}"\nNew: "${newText}"`, 'bot');
                            } else {
                                this.addMessage(`❌ Failed to edit response`, 'bot');
                                this.responses[index] = oldText;
                            }
                        }, 500);
                    } catch (error) {
                        this.responses[index] = oldText;
                        setTimeout(() => {
                            this.addMessage(`❌ Failed to edit response (network error)`, 'bot');
                        }, 500);
                    }
                } else {
                    setTimeout(() => {
                    this.addMessage(`❌ Invalid response index or empty text`, 'bot');
                }, 500);
            }
        } else if (cmd.startsWith('search ')) {
            const searchTerm = command.substring(7).trim().toLowerCase();
            const regularMatches = this.responses.filter((r, i) => r.toLowerCase().includes(searchTerm)).map((r, i) => `${this.responses.indexOf(r) + 1}: ${r}`);
            const allMatches = [...regularMatches];
            setTimeout(() => {
                if (allMatches.length > 0) {
                    this.addMessage(`🔍 SEARCH RESULTS for "${searchTerm}":\n${allMatches.join('\\n')}`, 'bot');
                } else {
                    this.addMessage(`🔍 No responses found containing "${searchTerm}"`, 'bot');
                }
            }, 500);
        } else if (cmd === 'backup') {
            const backup = {
                responses: [...this.responses],
                timestamp: new Date().toISOString()
            };
            localStorage.setItem('gemijaci_backup', JSON.stringify(backup));
            setTimeout(() => {
                this.addMessage(`💾 Backup created successfully!\nResponses: ${this.responses.length}\nTime: ${new Date().toLocaleString()}`, 'bot');
            }, 500);
        } else if (cmd === 'restore') {
            const backup = localStorage.getItem('gemijaci_backup');
            if (backup) {
                const data = JSON.parse(backup);
                this.responses = [...data.responses];
                try {
                    const success = await this.saveResponses();
                    setTimeout(() => {
                        if (success) {
                            this.addMessage(`✅ Restored from backup!\nResponses: ${this.responses.length}\nBackup from: ${new Date(data.timestamp).toLocaleString()}`, 'bot');
                        } else {
                            this.addMessage(`❌ Failed to save restored responses`, 'bot');
                        }
                    }, 500);
                } catch (error) {
                    setTimeout(() => {
                        this.addMessage(`❌ Failed to restore backup (network error)`, 'bot');
                    }, 500);
                }
            } else {
                setTimeout(() => {
                    this.addMessage(`❌ No backup found. Use 'backup' command first.`, 'bot');
                }, 500);
            }
        } else if (cmd === 'export') {
            const exportData = {
                responses: this.responses,
                exported: new Date().toISOString(),
                version: "1.0"
            };
            const dataStr = JSON.stringify(exportData, null, 2);
            setTimeout(() => {
                this.addMessage(`📤 EXPORT DATA (copy this):\n\`\`\`json\n${dataStr}\n\`\`\``, 'bot');
            }, 500);
        } else if (cmd === 'reset') {
            this.pendingClearCommand = 'reset';
            setTimeout(() => {
                this.addMessage("⚠️ WARNING: This will reset to default responses and delete all custom responses!\nType 'yes' to confirm or 'no' to cancel.", 'bot');
            }, 500);
        } else if (cmd === 'status') {
            const totalResponses = this.responses.length;
            const storage = localStorage.getItem('chinGPT_responses') ? "Custom responses loaded" : "Default responses";
            setTimeout(() => {
                this.addMessage(`📊 SYSTEM STATUS:\n• Total Responses: ${totalResponses}\n• Storage: ${storage}\n• Admin Session: Active 🔧\n• Last Updated: ${new Date().toLocaleString()}`, 'bot');
            }, 500);
        } else if (cmd === 'version') {
            setTimeout(() => {
                this.addMessage(`🤖 Gemijaci Version 2.0\n• Admin Panel: Enhanced\n• Storage: localStorage + Vercel\n• Response Management: Advanced\n\nBuilt with ❤️ for homework helpers!`, 'bot');
            }, 500);
        } else if (cmd === 'history') {
            const history = this.commandHistory || [];
            setTimeout(() => {
                if (history.length > 0) {
                    this.addMessage(`📜 COMMAND HISTORY (last 10):\n${history.slice(-10).map((h, i) => `${i + 1}. ${h.command} (${h.time})`).join('\n')}`, 'bot');
                } else {
                    this.addMessage(`📜 No command history available`, 'bot');
                }
            }, 500);
        } else if (cmd === 'stats') {
            const avgLength = this.responses.length > 0 ? Math.round(this.responses.reduce((sum, r) => sum + r.length, 0) / this.responses.length) : 0;
            const longest = this.responses.length > 0 ? Math.max(...this.responses.map(r => r.length)) : 0;
            setTimeout(() => {
                this.addMessage(`📊 DETAILED STATISTICS:\n• Total Responses: ${this.responses.length}\n• Average Length: ${avgLength} chars\n• Longest: ${longest} chars\n• Storage Used: ${JSON.stringify({responses: this.responses}).length} bytes\n• Session Commands: ${(this.commandHistory || []).length}`, 'bot');
            }, 500);
        } else if (cmd.startsWith('clone ')) {
            const cloneCmd = command.substring(6).trim();
            const index = parseInt(cloneCmd) - 1;
            if (index >= 0 && index < this.responses.length) {
                const cloned = this.responses[index];
                this.responses.push(cloned);
                try {
                    const success = await this.saveResponses();
                    setTimeout(() => {
                        if (success) {
                            this.addMessage(`✅ Cloned response: "${cloned}"`, 'bot');
                        } else {
                            this.responses.pop();
                            this.addMessage(`❌ Failed to clone response`, 'bot');
                        }
                    }, 500);
                } catch (error) {
                    this.responses.pop();
                    setTimeout(() => {
                        this.addMessage(`❌ Failed to clone response (network error)`, 'bot');
                    }, 500);
                }
            } else {
                setTimeout(() => {
                    this.addMessage(`❌ Invalid response index`, 'bot');
                }, 500);
            }
        } else if (cmd === 'remove duplicates') {
            const originalCount = this.responses.length;
            this.responses = [...new Set(this.responses)];
            const removed = originalCount - this.responses.length;
            try {
                const success = await this.saveResponses();
                setTimeout(() => {
                    if (success) {
                        this.addMessage(`✅ Removed ${removed} duplicate responses`, 'bot');
                    } else {
                        this.addMessage(`❌ Failed to save after removing duplicates`, 'bot');
                    }
                }, 500);
            } catch (error) {
                setTimeout(() => {
                    this.addMessage(`❌ Failed to remove duplicates (network error)`, 'bot');
                }, 500);
            }
        } else if (cmd === 'remove empty') {
            const originalCount = this.responses.length;
            this.responses = this.responses.filter(r => r.trim().length > 0);
            const removed = originalCount - this.responses.length;
            try {
                const success = await this.saveResponses();
                setTimeout(() => {
                    if (success) {
                        this.addMessage(`✅ Removed ${removed} empty responses`, 'bot');
                    } else {
                        this.addMessage(`❌ Failed to save after removing empty responses`, 'bot');
                    }
                }, 500);
            } catch (error) {
                setTimeout(() => {
                    this.addMessage(`❌ Failed to remove empty responses (network error)`, 'bot');
                }, 500);
            }
        } else if (cmd.startsWith('swap ')) {
            const parts = command.substring(5).trim().split(' ');
            const index1 = parseInt(parts[0]) - 1;
            const index2 = parseInt(parts[1]) - 1;
            if (index1 >= 0 && index1 < this.responses.length && index2 >= 0 && index2 < this.responses.length) {
                const temp = this.responses[index1];
                this.responses[index1] = this.responses[index2];
                this.responses[index2] = temp;
                try {
                    const success = await this.saveResponses();
                    setTimeout(() => {
                        if (success) {
                            this.addMessage(`✅ Swapped responses ${index1 + 1} and ${index2 + 1}`, 'bot');
                        } else {
                            // Swap back on failure
                            const temp = this.responses[index1];
                            this.responses[index1] = this.responses[index2];
                            this.responses[index2] = temp;
                            this.addMessage(`❌ Failed to swap responses`, 'bot');
                        }
                    }, 500);
                } catch (error) {
                    const temp = this.responses[index1];
                    this.responses[index1] = this.responses[index2];
                    this.responses[index2] = temp;
                    setTimeout(() => {
                        this.addMessage(`❌ Failed to swap responses (network error)`, 'bot');
                    }, 500);
                }
            } else {
                setTimeout(() => {
                    this.addMessage(`❌ Invalid response indices for swap`, 'bot');
                }, 500);
            }
        } else if (cmd === 'sort') {
            const backup = [...this.responses];
            this.responses.sort();
            try {
                const success = await this.saveResponses();
                setTimeout(() => {
                    if (success) {
                        this.addMessage(`✅ Sorted ${this.responses.length} responses alphabetically`, 'bot');
                    } else {
                        this.responses = backup;
                        this.addMessage(`❌ Failed to sort responses`, 'bot');
                    }
                }, 500);
            } catch (error) {
                this.responses = backup;
                setTimeout(() => {
                    this.addMessage(`❌ Failed to sort responses (network error)`, 'bot');
                }, 500);
            }
        } else if (cmd === 'shuffle') {
            const backup = [...this.responses];
            for (let i = this.responses.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [this.responses[i], this.responses[j]] = [this.responses[j], this.responses[i]];
            }
            try {
                const success = await this.saveResponses();
                setTimeout(() => {
                    if (success) {
                        this.addMessage(`✅ Shuffled ${this.responses.length} responses randomly`, 'bot');
                    } else {
                        this.responses = backup;
                        this.addMessage(`❌ Failed to shuffle responses`, 'bot');
                    }
                }, 500);
            } catch (error) {
                this.responses = backup;
                setTimeout(() => {
                    this.addMessage(`❌ Failed to shuffle responses (network error)`, 'bot');
                }, 500);
            }
        } else if (cmd.startsWith('filter ')) {
            const length = parseInt(command.substring(7).trim());
            const filtered = this.responses.filter(r => r.length <= length);
            setTimeout(() => {
                this.addMessage(`🔍 RESPONSES ≤ ${length} CHARACTERS (${filtered.length}):\n${filtered.map((r, i) => `${this.responses.indexOf(r) + 1}. ${r}`).join('\n')}`, 'bot');
            }, 500);
        } else if (cmd === 'random') {
            if (this.responses.length > 0) {
                const randomIndex = Math.floor(Math.random() * this.responses.length);
                const random = this.responses[randomIndex];
                setTimeout(() => {
                    this.addMessage(`🎲 RANDOM RESPONSE:\n#${randomIndex + 1}: "${random}"`, 'bot');
                }, 500);
            } else {
                setTimeout(() => {
                    this.addMessage(`🎲 No responses available`, 'bot');
                }, 500);
            }
        } else if (cmd === 'longest') {
            if (this.responses.length > 0) {
                let longest = this.responses[0];
                let longestIndex = 0;
                this.responses.forEach((r, i) => {
                    if (r.length > longest.length) {
                        longest = r;
                        longestIndex = i;
                    }
                });
                setTimeout(() => {
                    this.addMessage(`📏 LONGEST RESPONSE (${longest.length} chars):\n#${longestIndex + 1}: "${longest}"`, 'bot');
                }, 500);
            } else {
                setTimeout(() => {
                    this.addMessage(`📏 No responses available`, 'bot');
                }, 500);
            }
        } else if (cmd === 'shortest') {
            if (this.responses.length > 0) {
                let shortest = this.responses[0];
                let shortestIndex = 0;
                this.responses.forEach((r, i) => {
                    if (r.length < shortest.length) {
                        shortest = r;
                        shortestIndex = i;
                    }
                });
                setTimeout(() => {
                    this.addMessage(`📏 SHORTEST RESPONSE (${shortest.length} chars):\n#${shortestIndex + 1}: "${shortest}"`, 'bot');
                }, 500);
            } else {
                setTimeout(() => {
                    this.addMessage(`📏 No responses available`, 'bot');
                }, 500);
            }
        } else if (cmd === 'config') {
            setTimeout(() => {
                this.addMessage(`⚙️ CONFIGURATION:\n• Admin Mode: ${this.isAdminMode ? 'ON' : 'OFF'}\n• Debug Mode: ${this.debugMode ? 'ON' : 'OFF'}\n• Session Start: ${new Date(this.sessionStart).toLocaleString()}\n• Storage: localStorage\n• Platform: Vercel`, 'bot');
            }, 500);
        } else if (cmd.startsWith('help ')) {
            const helpCmd = command.substring(5).trim();
            const helpText = this.getDetailedHelp(helpCmd);
            setTimeout(() => {
                this.addMessage(helpText, 'bot');
            }, 500);
        } else {
            setTimeout(() => {
                this.addMessage("❌ Unknown command. Type 'help' for available commands.", 'bot');
            }, 500);
        }
    }
}

// Initialize the chatbot when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new RandomChatbot();
});