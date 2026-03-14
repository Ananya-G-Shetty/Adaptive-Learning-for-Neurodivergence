// Learning page JavaScript

document.addEventListener('DOMContentLoaded', function() {
    // Get content data
    const contentDataEl = document.getElementById('content-data');
    if (!contentDataEl) return;
    
    const contentData = JSON.parse(contentDataEl.textContent);
    
    // State
    let currentChunkIndex = 0;
    let chunks = [];
    let isSimplified = true;
    let speechSynthesis = window.speechSynthesis;
    let speechUtterance = null;
    let startTime = Date.now();
    let breakTimer = null;
    
    // Elements
    const contentChunksEl = document.getElementById('content-chunks');
    const prevBtn = document.getElementById('prev-chunk');
    const nextBtn = document.getElementById('next-chunk');
    const currentChunkEl = document.getElementById('current-chunk');
    const totalChunksEl = document.getElementById('total-chunks');
    const readingProgressEl = document.getElementById('reading-progress');
    const panelToggle = document.getElementById('panel-toggle');
    const panelContent = document.getElementById('panel-content');
    const readingRuler = document.getElementById('reading-ruler');
    const readingArea = document.getElementById('reading-area');
    
    // Initialize
    init();
    
    function init() {
        // Load content
        loadContent(isSimplified ? contentData.simplified : contentData.original);
        
        // Setup controls
        setupControls();
        
        // Setup navigation
        setupNavigation();
        
        // Setup reading ruler
        setupReadingRuler();
        
        // Setup TTS
        setupTextToSpeech();
        
        // Setup break reminders
        if (contentData.breakReminders) {
            setupBreakReminders();
        }
        
        // Track time spent
        window.addEventListener('beforeunload', saveProgress);
    }
    
    function loadContent(content) {
        // Split content into chunks based on chunk size setting
        const sentences = content.split(/(?<=[.!?])\s+/);
        chunks = [];
        
        for (let i = 0; i < sentences.length; i += contentData.chunkSize) {
            const chunk = sentences.slice(i, i + contentData.chunkSize).join(' ');
            chunks.push(chunk);
        }
        
        // Render chunks
        renderChunks();
        updateNavigation();
    }
    
    function renderChunks() {
        contentChunksEl.innerHTML = '';
        
        chunks.forEach((chunk, index) => {
            const chunkEl = document.createElement('div');
            chunkEl.className = 'content-chunk' + (index === currentChunkIndex ? ' active' : '');
            chunkEl.innerHTML = `<p>${chunk}</p>`;
            contentChunksEl.appendChild(chunkEl);
        });
        
        totalChunksEl.textContent = chunks.length;
    }
    
    function showChunk(index) {
        const chunkEls = document.querySelectorAll('.content-chunk');
        chunkEls.forEach((el, i) => {
            el.classList.toggle('active', i === index);
        });
        
        currentChunkIndex = index;
        currentChunkEl.textContent = index + 1;
        
        updateNavigation();
        updateProgress();
        
        // Stop TTS when changing chunks
        if (speechSynthesis && speechSynthesis.speaking) {
            speechSynthesis.cancel();
        }
    }
    
    function updateNavigation() {
        prevBtn.disabled = currentChunkIndex === 0;
        nextBtn.disabled = currentChunkIndex === chunks.length - 1;
        
        // Update button text for last chunk
        if (currentChunkIndex === chunks.length - 1) {
            nextBtn.innerHTML = `Complete <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M16.6666 5L7.49998 14.1667L3.33331 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`;
        } else {
            nextBtn.innerHTML = `Next <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M4 10H16M16 10L10 4M16 10L10 16" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`;
        }
    }
    
    function updateProgress() {
        const progress = ((currentChunkIndex + 1) / chunks.length) * 100;
        if (readingProgressEl) {
            readingProgressEl.style.width = progress + '%';
        }
    }
    
    function setupControls() {
        // Panel toggle
        if (panelToggle && panelContent) {
            panelToggle.addEventListener('click', () => {
                panelContent.classList.toggle('open');
            });
        }
        
        // Font size slider
        const fontSizeSlider = document.getElementById('font-size-slider');
        const fontSizeValue = document.getElementById('font-size-value');
        if (fontSizeSlider) {
            fontSizeSlider.addEventListener('input', (e) => {
                const value = e.target.value;
                document.documentElement.style.setProperty('--reading-size', value + 'px');
                fontSizeValue.textContent = value + 'px';
            });
        }
        
        // Line height slider
        const lineHeightSlider = document.getElementById('line-height-slider');
        const lineHeightValue = document.getElementById('line-height-value');
        if (lineHeightSlider) {
            lineHeightSlider.addEventListener('input', (e) => {
                const value = e.target.value;
                document.documentElement.style.setProperty('--reading-line-height', value);
                lineHeightValue.textContent = value;
            });
        }
        
        // Letter spacing slider
        const letterSpacingSlider = document.getElementById('letter-spacing-slider');
        const letterSpacingValue = document.getElementById('letter-spacing-value');
        if (letterSpacingSlider) {
            letterSpacingSlider.addEventListener('input', (e) => {
                const value = e.target.value;
                document.documentElement.style.setProperty('--reading-letter-spacing', value + 'em');
                letterSpacingValue.textContent = value + 'em';
            });
        }
        
        // Theme buttons
        const themeButtons = document.querySelectorAll('.theme-btn');
        themeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const theme = btn.dataset.theme;
                document.body.className = document.body.className.replace(/theme-\w+/g, '') + ' theme-' + theme;
                
                themeButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
        
        // Reading guide toggle
        const readingGuideToggle = document.getElementById('reading-guide-toggle');
        if (readingGuideToggle) {
            readingGuideToggle.addEventListener('change', (e) => {
                if (readingRuler) {
                    readingRuler.classList.toggle('visible', e.target.checked);
                }
            });
        }
        
        // Focus mode toggle
        const focusModeToggle = document.getElementById('focus-mode-toggle');
        if (focusModeToggle) {
            focusModeToggle.addEventListener('change', (e) => {
                document.body.classList.toggle('focus-mode', e.target.checked);
            });
        }
        
        // TTS toggle
        const ttsToggle = document.getElementById('tts-toggle');
        const ttsControls = document.getElementById('tts-controls');
        if (ttsToggle && ttsControls) {
            ttsToggle.addEventListener('change', (e) => {
                ttsControls.hidden = !e.target.checked;
            });
        }
        
        // Content mode buttons
        const simplifiedBtn = document.getElementById('simplified-mode-btn');
        const originalBtn = document.getElementById('original-mode-btn');
        
        if (simplifiedBtn && originalBtn) {
            simplifiedBtn.addEventListener('click', () => {
                isSimplified = true;
                simplifiedBtn.classList.add('active');
                originalBtn.classList.remove('active');
                currentChunkIndex = 0;
                loadContent(contentData.simplified);
            });
            
            originalBtn.addEventListener('click', () => {
                isSimplified = false;
                originalBtn.classList.add('active');
                simplifiedBtn.classList.remove('active');
                currentChunkIndex = 0;
                loadContent(contentData.original);
            });
        }
        
        // Save settings button
        const saveSettingsBtn = document.getElementById('save-settings-btn');
        if (saveSettingsBtn) {
            saveSettingsBtn.addEventListener('click', async () => {
                const settings = {
                    font_size: parseInt(document.getElementById('font-size-slider')?.value || 18),
                    line_height: parseFloat(document.getElementById('line-height-slider')?.value || 1.8),
                    letter_spacing: parseFloat(document.getElementById('letter-spacing-slider')?.value || 0.05),
                    show_reading_guide: document.getElementById('reading-guide-toggle')?.checked,
                    focus_mode: document.getElementById('focus-mode-toggle')?.checked,
                    text_to_speech: document.getElementById('tts-toggle')?.checked
                };
                
                try {
                    const response = await fetch('/api/preferences', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(settings)
                    });
                    
                    if (response.ok) {
                        showNotification('Settings saved!');
                    }
                } catch (error) {
                    console.error('Error saving settings:', error);
                }
            });
        }
    }
    
    function setupNavigation() {
        prevBtn.addEventListener('click', () => {
            if (currentChunkIndex > 0) {
                showChunk(currentChunkIndex - 1);
            }
        });
        
        nextBtn.addEventListener('click', () => {
            if (currentChunkIndex < chunks.length - 1) {
                showChunk(currentChunkIndex + 1);
            } else {
                // Complete lesson
                completeLesson();
            }
        });
        
        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                if (currentChunkIndex > 0) {
                    showChunk(currentChunkIndex - 1);
                }
            } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                if (currentChunkIndex < chunks.length - 1) {
                    showChunk(currentChunkIndex + 1);
                }
            }
        });
    }
    
    function setupReadingRuler() {
        if (!readingRuler || !readingArea) return;
        
        readingArea.addEventListener('mousemove', (e) => {
            if (!readingRuler.classList.contains('visible')) return;
            
            const rect = readingArea.getBoundingClientRect();
            const y = e.clientY - rect.top - 20;
            readingRuler.style.top = Math.max(0, y) + 'px';
        });
    }
    
    function setupTextToSpeech() {
        if (!speechSynthesis) return;
        
        const playBtn = document.getElementById('tts-play');
        const pauseBtn = document.getElementById('tts-pause');
        const speedSlider = document.getElementById('tts-speed');
        const speedLabel = document.getElementById('tts-speed-label');
        
        if (!playBtn || !pauseBtn) return;
        
        playBtn.addEventListener('click', () => {
            const currentChunk = chunks[currentChunkIndex];
            if (!currentChunk) return;
            
            speechUtterance = new SpeechSynthesisUtterance(currentChunk);
            speechUtterance.rate = parseFloat(speedSlider?.value || 1);
            
            speechUtterance.onend = () => {
                playBtn.hidden = false;
                pauseBtn.hidden = true;
            };
            
            speechSynthesis.speak(speechUtterance);
            playBtn.hidden = true;
            pauseBtn.hidden = false;
        });
        
        pauseBtn.addEventListener('click', () => {
            if (speechSynthesis.speaking) {
                speechSynthesis.cancel();
                playBtn.hidden = false;
                pauseBtn.hidden = true;
            }
        });
        
        if (speedSlider && speedLabel) {
            speedSlider.addEventListener('input', (e) => {
                speedLabel.textContent = e.target.value + 'x';
                if (speechUtterance) {
                    speechUtterance.rate = parseFloat(e.target.value);
                }
            });
        }
    }
    
    function setupBreakReminders() {
        const breakInterval = contentData.breakInterval * 60 * 1000; // Convert to milliseconds
        
        breakTimer = setTimeout(() => {
            showBreakModal();
        }, breakInterval);
    }
    
    function showBreakModal() {
        const modal = document.getElementById('break-modal');
        if (!modal) return;
        
        modal.hidden = false;
        
        const skipBtn = document.getElementById('skip-break');
        const takeBreakBtn = document.getElementById('take-break');
        
        skipBtn.addEventListener('click', () => {
            modal.hidden = true;
            // Reset timer
            if (contentData.breakReminders) {
                setupBreakReminders();
            }
        }, { once: true });
        
        takeBreakBtn.addEventListener('click', () => {
            modal.hidden = true;
            // Show break timer (simplified version - just close and restart)
            showNotification('Taking a 5-minute break. The lesson will be here when you return!');
            setTimeout(() => {
                if (contentData.breakReminders) {
                    setupBreakReminders();
                }
            }, 5 * 60 * 1000);
        }, { once: true });
    }
    
    function completeLesson() {
        saveProgress(100);
        showNotification('Congratulations! You completed this lesson!');
        
        // Redirect to dashboard after a delay
        setTimeout(() => {
            window.location.href = '/dashboard';
        }, 2000);
    }
    
    async function saveProgress(completion = null) {
        const timeSpent = Math.floor((Date.now() - startTime) / 1000);
        const completionPercentage = completion || ((currentChunkIndex + 1) / chunks.length) * 100;
        
        try {
            await fetch('/api/progress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content_id: contentData.id,
                    completion_percentage: Math.round(completionPercentage),
                    time_spent: timeSpent,
                    last_position: currentChunkIndex
                })
            });
        } catch (error) {
            console.error('Error saving progress:', error);
        }
    }
    
    // Utility function from main.js
    function showNotification(message, type = 'success') {
        const existing = document.querySelector('.notification');
        if (existing) existing.remove();
        
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `<span>${message}</span>`;
        notification.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            background: ${type === 'success' ? '#10b981' : '#ef4444'};
            color: white;
            border-radius: 0.5rem;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 9999;
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 3000);
    }
});
