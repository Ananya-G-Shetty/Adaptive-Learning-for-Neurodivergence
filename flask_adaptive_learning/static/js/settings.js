// Settings page JavaScript

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('settings-form');
    const previewEl = document.getElementById('typography-preview');
    
    // Initialize sliders with display updates
    initSliders();
    
    // Initialize color inputs
    initColorInputs();
    
    // Profile preset changes
    initProfilePresets();
    
    // Form submission
    initFormSubmission();
    
    // Reset button
    initResetButton();
    
    function initSliders() {
        const sliders = [
            { id: 'font_size', display: 'font_size_display', suffix: 'px', cssVar: 'font-size' },
            { id: 'line_height', display: 'line_height_display', suffix: '', cssVar: 'line-height' },
            { id: 'letter_spacing', display: 'letter_spacing_display', suffix: 'em', cssVar: 'letter-spacing' },
            { id: 'word_spacing', display: 'word_spacing_display', suffix: 'em', cssVar: 'word-spacing' },
            { id: 'reading_speed', display: 'reading_speed_display', suffix: ' WPM' },
            { id: 'chunk_size', display: 'chunk_size_display', suffix: ' sentences' },
            { id: 'break_interval', display: 'break_interval_display', suffix: ' minutes' }
        ];
        
        sliders.forEach(({ id, display, suffix, cssVar }) => {
            const slider = document.getElementById(id);
            const displayEl = document.getElementById(display);
            
            if (slider && displayEl) {
                slider.addEventListener('input', () => {
                    displayEl.textContent = slider.value + suffix;
                    
                    // Update preview for typography settings
                    if (cssVar) {
                        updatePreview();
                    }
                });
            }
        });
        
        // Font family change
        const fontFamily = document.getElementById('font_family');
        if (fontFamily) {
            fontFamily.addEventListener('change', updatePreview);
        }
    }
    
    function initColorInputs() {
        const colorInputs = [
            { color: 'background_color', text: 'background_color_text' },
            { color: 'text_color', text: 'text_color_text' }
        ];
        
        colorInputs.forEach(({ color, text }) => {
            const colorInput = document.getElementById(color);
            const textInput = document.getElementById(text);
            
            if (colorInput && textInput) {
                colorInput.addEventListener('input', () => {
                    textInput.value = colorInput.value;
                    updatePreview();
                });
                
                textInput.addEventListener('input', () => {
                    if (/^#[0-9A-Fa-f]{6}$/.test(textInput.value)) {
                        colorInput.value = textInput.value;
                        updatePreview();
                    }
                });
            }
        });
        
        // Theme mode changes
        const themeModes = document.querySelectorAll('input[name="theme_mode"]');
        themeModes.forEach(radio => {
            radio.addEventListener('change', () => {
                applyThemePreset(radio.value);
            });
        });
    }
    
    function applyThemePreset(theme) {
        const themes = {
            warm: { bg: '#fdf6e3', text: '#333333' },
            cool: { bg: '#e8f4f8', text: '#2c3e50' },
            dark: { bg: '#1a1a2e', text: '#e4e4e7' },
            'high-contrast': { bg: '#000000', text: '#ffffff' }
        };
        
        if (themes[theme]) {
            const bgInput = document.getElementById('background_color');
            const bgText = document.getElementById('background_color_text');
            const textInput = document.getElementById('text_color');
            const textText = document.getElementById('text_color_text');
            
            if (bgInput) bgInput.value = themes[theme].bg;
            if (bgText) bgText.value = themes[theme].bg;
            if (textInput) textInput.value = themes[theme].text;
            if (textText) textText.value = themes[theme].text;
            
            updatePreview();
        }
    }
    
    function initProfilePresets() {
        const profileInputs = document.querySelectorAll('input[name="profile_type"]');
        
        profileInputs.forEach(input => {
            input.addEventListener('change', () => {
                const profile = input.value;
                applyProfilePreset(profile);
            });
        });
    }
    
    function applyProfilePreset(profile) {
        const presets = {
            dyslexia: {
                font_family: 'OpenDyslexic',
                font_size: 20,
                line_height: 2.0,
                letter_spacing: 0.12,
                word_spacing: 0.3,
                theme_mode: 'warm',
                show_reading_guide: true,
                dyslexia_ruler: true,
                syllable_highlighting: true,
                chunk_size: 2
            },
            adhd: {
                font_family: 'Arial',
                font_size: 18,
                line_height: 1.8,
                letter_spacing: 0.05,
                word_spacing: 0.2,
                theme_mode: 'cool',
                focus_mode: true,
                reduce_animations: true,
                show_progress_bar: true,
                break_reminders: true,
                break_interval: 15,
                chunk_size: 2
            },
            custom: {
                // Keep current settings
            }
        };
        
        const preset = presets[profile];
        if (preset && profile !== 'custom') {
            // Apply preset values
            Object.entries(preset).forEach(([key, value]) => {
                const element = document.querySelector(`[name="${key}"]`);
                if (element) {
                    if (element.type === 'checkbox') {
                        element.checked = value;
                    } else if (element.type === 'radio') {
                        const radio = document.querySelector(`[name="${key}"][value="${value}"]`);
                        if (radio) radio.checked = true;
                    } else {
                        element.value = value;
                    }
                    
                    // Update displays
                    const displayEl = document.getElementById(key + '_display');
                    if (displayEl) {
                        const suffix = getSuffix(key);
                        displayEl.textContent = value + suffix;
                    }
                }
            });
            
            // Apply theme preset
            if (preset.theme_mode) {
                applyThemePreset(preset.theme_mode);
            }
            
            updatePreview();
        }
    }
    
    function getSuffix(key) {
        const suffixes = {
            font_size: 'px',
            line_height: '',
            letter_spacing: 'em',
            word_spacing: 'em',
            reading_speed: ' WPM',
            chunk_size: ' sentences',
            break_interval: ' minutes'
        };
        return suffixes[key] || '';
    }
    
    function updatePreview() {
        if (!previewEl) return;
        
        const fontFamily = document.getElementById('font_family')?.value || 'Open Sans';
        const fontSize = document.getElementById('font_size')?.value || 18;
        const lineHeight = document.getElementById('line_height')?.value || 1.8;
        const letterSpacing = document.getElementById('letter_spacing')?.value || 0.05;
        const wordSpacing = document.getElementById('word_spacing')?.value || 0.2;
        const bgColor = document.getElementById('background_color')?.value || '#fdf6e3';
        const textColor = document.getElementById('text_color')?.value || '#333333';
        
        previewEl.style.fontFamily = fontFamily + ', sans-serif';
        previewEl.style.fontSize = fontSize + 'px';
        previewEl.style.lineHeight = lineHeight;
        previewEl.style.letterSpacing = letterSpacing + 'em';
        previewEl.style.wordSpacing = wordSpacing + 'em';
        previewEl.style.backgroundColor = bgColor;
        previewEl.style.color = textColor;
    }
    
    function initFormSubmission() {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const btn = form.querySelector('button[type="submit"]');
            const btnText = btn.querySelector('.btn-text');
            const btnLoading = btn.querySelector('.btn-loading');
            const saveMessage = document.getElementById('save-message');
            
            // Show loading
            btn.disabled = true;
            btnText.hidden = true;
            btnLoading.hidden = false;
            
            // Collect form data
            const formData = new FormData(form);
            const data = {};
            
            // Handle regular inputs
            for (const [key, value] of formData.entries()) {
                if (key === 'profile_type' || key === 'theme_mode') {
                    data[key] = value;
                } else if (!isNaN(value) && value !== '') {
                    data[key] = parseFloat(value);
                } else {
                    data[key] = value;
                }
            }
            
            // Handle checkboxes (they only appear in formData if checked)
            const checkboxes = form.querySelectorAll('input[type="checkbox"]');
            checkboxes.forEach(cb => {
                data[cb.name] = cb.checked;
            });
            
            try {
                const response = await fetch('/api/preferences', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                
                if (response.ok) {
                    saveMessage.hidden = false;
                    setTimeout(() => {
                        saveMessage.hidden = true;
                    }, 3000);
                } else {
                    throw new Error('Failed to save');
                }
            } catch (error) {
                alert('Failed to save settings. Please try again.');
            } finally {
                btn.disabled = false;
                btnText.hidden = false;
                btnLoading.hidden = true;
            }
        });
    }
    
    function initResetButton() {
        const resetBtn = document.getElementById('reset-defaults');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                const selectedProfile = document.querySelector('input[name="profile_type"]:checked')?.value;
                if (selectedProfile && selectedProfile !== 'custom') {
                    applyProfilePreset(selectedProfile);
                }
            });
        }
    }
    
    // Initial preview update
    updatePreview();
});
