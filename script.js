document.addEventListener('DOMContentLoaded', () => {
    const promptInput = document.getElementById('prompt-input');
    const analyzeButton = document.getElementById('analyze-button');
    const resultsSection = document.getElementById('results-section');
    const analysisOutput = document.getElementById('analysis-output');
    const refineSection = document.getElementById('refine-section');
    const refineButton = document.getElementById('refine-button');
    const refinedPromptContainer = document.getElementById('refined-prompt-container');

    // Color detection and highlighting functionality
    function detectColors(text) {
        const colorPatterns = [
            // Hex colors (3 or 6 digits)
            /#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})\b/g,
            // RGB/RGBA
            /rgb\s*\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)/gi,
            /rgba\s*\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*([01]?\.?\d*)\s*\)/gi,
            // HSL/HSLA
            /hsl\s*\(\s*(\d{1,3})\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%\s*\)/gi,
            /hsla\s*\(\s*(\d{1,3})\s*,\s*(\d{1,3})%\s*,\s*(\d{1,3})%\s*,\s*([01]?\.?\d*)\s*\)/gi,
            // Named colors (common ones)
            /\b(red|blue|green|yellow|orange|purple|pink|brown|black|white|gray|grey|cyan|magenta|lime|navy|maroon|olive|teal|silver|gold|violet|indigo|turquoise|crimson|coral|salmon|khaki|plum|tan|beige|ivory|azure|lavender|fuchsia|aqua)\b/gi
        ];

        const colors = new Set();
        let matches = [];
        
        colorPatterns.forEach(pattern => {
            let match;
            while ((match = pattern.exec(text)) !== null) {
                colors.add(match[0]);
                matches.push({
                    color: match[0],
                    index: match.index,
                    length: match[0].length
                });
            }
        });

        return { colors: Array.from(colors), matches };
    }

    function createColorPalette(colors, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        let paletteDiv = container.querySelector('.color-palette');
        if (!paletteDiv) {
            paletteDiv = document.createElement('div');
            paletteDiv.className = 'color-palette';
            container.insertBefore(paletteDiv, container.firstChild);
        }

        if (colors.length === 0) {
            paletteDiv.classList.add('hidden');
            return;
        }

        paletteDiv.classList.remove('hidden');
        paletteDiv.innerHTML = '';

        colors.forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = 'color-swatch';
            swatch.style.backgroundColor = color;
            swatch.setAttribute('data-color', color);
            
            swatch.addEventListener('mouseenter', () => highlightColorInText(color, containerId));
            swatch.addEventListener('mouseleave', () => removeColorHighlight(containerId));
            
            paletteDiv.appendChild(swatch);
        });
    }

    function highlightColorInText(color, containerId) {
        const container = document.getElementById(containerId);
        const textarea = container.querySelector('textarea');
        if (!textarea) return;

        const text = textarea.value;
        const escapedColor = color.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escapedColor}\\b`, 'gi');
        
        // Create a preview div to show highlighted text
        let previewDiv = container.querySelector('.text-preview');
        if (!previewDiv) {
            previewDiv = document.createElement('div');
            previewDiv.className = 'text-preview';
            previewDiv.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                pointer-events: none;
                background: transparent;
                padding: 20px;
                font-family: 'Roboto Mono', monospace;
                font-size: 1rem;
                line-height: 1.6;
                white-space: pre-wrap;
                overflow: hidden;
                z-index: 1;
            `;
            textarea.parentNode.style.position = 'relative';
            textarea.parentNode.appendChild(previewDiv);
        }

        const highlightedText = text.replace(regex, `<span class="highlighted-color">${color}</span>`);
        previewDiv.innerHTML = highlightedText;
        previewDiv.style.display = 'block';
    }

    function removeColorHighlight(containerId) {
        const container = document.getElementById(containerId);
        const previewDiv = container.querySelector('.text-preview');
        if (previewDiv) {
            previewDiv.style.display = 'none';
        }
    }

    function updateColorPalette(text, containerId) {
        const { colors } = detectColors(text);
        createColorPalette(colors, containerId);
    }

    // Add event listeners for color detection
    promptInput.addEventListener('input', () => {
        updateColorPalette(promptInput.value, 'prompt-section');
    });

    // Initial color detection
    updateColorPalette(promptInput.value, 'prompt-section');

    const principles = [
        {
            name: "Clarity & Specificity",
            description: "Does the prompt use precise, unambiguous language? Does it clearly define the task, avoiding vague terms like 'make it better'? (Combines 'Clarity Over Brevity' and 'Specificity Drives Quality')"
        },
        {
            name: "Contextual Richness",
            description: "Does the prompt provide sufficient context for the AI to excel? This includes the target audience, the purpose of the output, background information, and any relevant domain knowledge. ('Context is King')"
        },
        {
            name: "Example-Driven Guidance",
            description: "Does the prompt effectively use examples (single or few-shot) to demonstrate the desired style, format, or structure of the output?"
        },
        {
            name: "Structured Thinking",
            description: "For complex tasks, does the prompt guide the AI's reasoning process? Does it break the problem down into logical steps or ask for a chain-of-thought explanation?"
        },
        {
            name: "Advanced Techniques",
            description: "Does the prompt leverage more advanced techniques like assigning a specific role/persona ('Act as a...'), applying constraints, or using meta-prompting?"
        }
    ];

    const refineSystemPrompt = `You are a world-class prompt engineering expert. Your task is to rewrite and improve a user's prompt.

You will be given:
1.  The user's original prompt.
2.  A list of "improvement areas" with feedback on what to fix. These are the principles the user has selected to improve.
3.  A list of "preservation areas". These are principles where the prompt is already strong.

Your goal is to generate a new, improved prompt that surgically enhances the "improvement areas" while carefully preserving the strengths of the "preservation areas".

- **DO:** Rewrite the original prompt to be a better, more effective prompt.
- **DO:** Incorporate the specific feedback for the principles listed under "improvement areas".
- **DO:** Meticulously ensure that the parts of the prompt related to the "preservation areas" are not weakened or removed. The new prompt must maintain its quality in these aspects.
- **DO NOT:** Just explain what to do or add conversational text like "Here is the refined prompt:".
- **DO NOT:** Talk to the user or add conversational text.

Respond ONLY with the rewritten prompt as a plain text string. Do not include any explanations, greetings, or markdown formatting. Just output the text of the new prompt.`;

    async function analyzePrinciple(principle, userPrompt) {
        const systemPromptForPrinciple = `You are an expert prompt evaluator. Your task is to analyze a user's prompt based *only* on the following principle:

**Principle: ${principle.name}**
**Description:** ${principle.description}

Critically evaluate how well the prompt adheres to this principle. Provide a score from 0 to 20 (where 20 is a perfect score) and concise, actionable feedback explaining your reasoning.

IMPORTANT: When creating the feedback string, you MUST ensure that any double quotes (") are properly escaped with a backslash (e.g., \\"). This is critical for generating valid JSON.

Respond ONLY with a valid JSON object following this exact schema. Do not include any other text, markdown, or explanations.
{
  "score": <number_from_0_to_20>,
  "feedback": "<string_feedback>"
}`;

        const completion = await websim.chat.completions.create({
            messages: [
                { role: "system", content: systemPromptForPrinciple },
                { role: "user", content: userPrompt },
            ],
            json: true,
        });

        const rawContent = completion.content;
        const match = rawContent.match(/{[\s\S]*}/);
        if (match) {
            const jsonString = match[0];
            try {
                const result = JSON.parse(jsonString);
                return { principle: principle.name, ...result };
            } catch (e) {
                console.error(`Error parsing JSON for principle ${principle.name}:`, e);
                console.error('Raw content was:', rawContent);
                throw new Error(`Failed to parse analysis for ${principle.name}.`);
            }
        } else {
            console.error(`Invalid JSON response for principle ${principle.name}:`, rawContent);
            throw new Error(`Failed to get a valid analysis for ${principle.name}.`);
        }
    }

    async function getSummaryAndGrade(analysisResults) {
        const totalScore = analysisResults.reduce((sum, item) => sum + (item.score || 0), 0);

        const analysisText = analysisResults.map(item =>
            `- ${item.principle} (Score: ${item.score}/20): ${item.feedback}`
        ).join('\n');

        const systemPromptForSummary = `You are an expert prompt evaluator. Based on the following detailed analysis of a user's prompt, you need to provide a final summary.

**Detailed Analysis:**
${analysisText}

**Total Score:** ${totalScore} out of 100.

Your tasks:
1.  Assign a final grade based on the total score:
    -   90-100: A (Excellent)
    -   80-89: B (Good)
    -   70-79: C (Average)
    -   60-69: D (Below Average)
    -   0-59: F (Poor)
2.  Write a brief, one-sentence summary of the evaluation. This summary should highlight the overall quality and mention the single most important area for improvement based on the lowest-scoring principles.

Respond ONLY with a valid JSON object following this exact schema. Do not include any other text.
{
  "grade": "<A-F_string>",
  "summary": "<one_sentence_summary_string>"
}`;

        const completion = await websim.chat.completions.create({
            messages: [
                { role: "system", content: systemPromptForSummary },
                { role: "user", content: "Provide the final grade and summary based on the analysis." }
            ],
            json: true,
        });

        const rawContent = completion.content;
        const match = rawContent.match(/{[\s\S]*}/);
        if (match) {
            const jsonString = match[0];
            try {
                const summaryResult = JSON.parse(jsonString);
                return { totalScore, ...summaryResult };
            } catch (e) {
                console.error('Error parsing JSON for summary:', e);
                console.error('Raw content was:', rawContent);
                throw new Error("Failed to parse the final summary.");
            }
        } else {
            console.error('Invalid JSON response for summary:', rawContent);
            throw new Error("Failed to get a valid summary.");
        }
    }

    analyzeButton.addEventListener('click', async () => {
        const userPrompt = promptInput.value.trim();
        if (!userPrompt) {
            resultsSection.classList.remove('hidden');
            analysisOutput.innerHTML = `<p>Please enter a prompt to analyze.</p>`;
            return;
        }

        resultsSection.classList.remove('hidden');
        refineSection.classList.add('hidden');
        refinedPromptContainer.classList.add('hidden');
        analysisOutput.innerHTML = `
            <div class="loader-content">
                <div class="spinner"></div>
                <p>Analyzing your prompt step-by-step...</p>
            </div>
        `;

        try {
            // 1. Analyze each principle in parallel
            const analysisPromises = principles.map(p => analyzePrinciple(p, userPrompt));
            const analysisResults = await Promise.all(analysisPromises);

            // 2. Get the summary and grade based on the collected analysis
            const summaryData = await getSummaryAndGrade(analysisResults);

            // 3. Combine everything into the final data object
            const finalData = {
                analysis: analysisResults,
                totalScore: summaryData.totalScore,
                grade: summaryData.grade,
                summary: summaryData.summary,
            };

            displayResults(finalData);

        } catch (error) {
            console.error('Error analyzing prompt:', error);
            analysisOutput.innerHTML = `<p style="color: #e43f5a;">An error occurred while analyzing the prompt. ${error.message}. Please try again.</p>`;
        }
    });

    function displayResults(data) {
        if (!data || !data.analysis || data.totalScore === undefined || !data.grade || !data.summary) {
             analysisOutput.innerHTML = `<p style="color: #e43f5a;">The AI returned an unexpected response format. Please try again.</p>`;
             console.error("Unexpected response format:", data);
             return;
        }

        let gradeColor = '#e43f5a'; // Red for F/D
        if (data.grade === 'A' || data.grade === 'B') {
            gradeColor = '#2ecc71'; // Green for A/B
        } else if (data.grade === 'C') {
            gradeColor = '#f1c40f'; // Yellow for C
        }

        let html = `
            <div class="score-card">
                <div class="score-grade" style="color: ${gradeColor};">${data.grade}</div>
                <div class="score-total">Total Score: ${data.totalScore} / 100</div>
                <p class="summary">${data.summary}</p>
            </div>
        `;

        data.analysis.forEach(item => {
            const percentage = (item.score / 20) * 100;
            let itemColor = '#e43f5a';
            if (percentage >= 80) itemColor = '#2ecc71';
            else if (percentage >= 70) itemColor = '#f1c40f';

            html += `
                <div class="analysis-item selected-for-refinement" data-principle="${item.principle}" data-feedback="${item.feedback}" data-selected="true">
                    <div class="analysis-item-header">
                        <h3>${item.principle}</h3>
                        <span class="item-score" style="color: ${itemColor};">${item.score} / 20</span>
                    </div>
                    <div class="score-bar-container">
                        <div class="score-bar" style="width: ${percentage}%; background-color: ${itemColor};"></div>
                    </div>
                    <p>${item.feedback}</p>
                </div>
            `;
        });
        
        analysisOutput.innerHTML = html;

        // Add click listeners to analysis items to toggle selection
        analysisOutput.querySelectorAll('.analysis-item').forEach(itemEl => {
            itemEl.addEventListener('click', () => {
                const isSelected = itemEl.dataset.selected === 'true';
                itemEl.dataset.selected = isSelected ? 'false' : 'true';
                itemEl.classList.toggle('selected-for-refinement');
            });
        });

        refineSection.classList.remove('hidden');
        refinedPromptContainer.classList.add('hidden');
        refinedPromptContainer.innerHTML = ''; // Clear previous refined prompt
    }
    
    refineButton.addEventListener('click', async () => {
        const originalPrompt = promptInput.value.trim();
        const allItems = document.querySelectorAll('#analysis-output .analysis-item');
        const selectedItems = Array.from(allItems).filter(item => item.dataset.selected === 'true');
        const deselectedItems = Array.from(allItems).filter(item => item.dataset.selected === 'false');

        if (selectedItems.length === 0) {
            // A non-blocking way to show an error might be better, but alert is simple and effective.
            const refineBtn = document.getElementById('refine-button');
            const originalText = refineBtn.textContent;
            refineBtn.textContent = 'Please select a principle first!';
            setTimeout(() => {
                refineBtn.textContent = originalText;
            }, 2000);
            return;
        }

        let improvementAreas = 'Focus on improving the prompt in these areas:\n';
        selectedItems.forEach(item => {
            improvementAreas += `- **${item.dataset.principle}**: ${item.dataset.feedback}\n`;
        });

        let preservationAreas = '';
        if (deselectedItems.length > 0) {
            preservationAreas += '\nThe prompt is already good in these areas. DO NOT degrade these aspects while making your improvements. Preserve these strengths:\n';
            deselectedItems.forEach(item => {
                preservationAreas += `- **${item.dataset.principle}**\n`;
            });
        }

        const userMessageForRefinement = `Original Prompt:\n"${originalPrompt}"\n\n${improvementAreas}${preservationAreas}`;

        refinedPromptContainer.classList.remove('hidden');
        refinedPromptContainer.innerHTML = `
            <div class="loader-content">
                <div class="spinner"></div>
                <p>Generating refined prompt...</p>
            </div>
        `;

        try {
            const completion = await websim.chat.completions.create({
                messages: [
                    { role: 'system', content: refineSystemPrompt },
                    { role: 'user', content: userMessageForRefinement }
                ]
            });

            const refinedPrompt = completion.content.trim().replace(/^"|"$/g, ''); // Remove quotes if AI wraps it

            refinedPromptContainer.innerHTML = `
                <h4>Suggested New Prompt:</h4>
                <div id="refined-prompt-section">
                    <textarea id="refined-prompt-output" readonly>${refinedPrompt}</textarea>
                </div>
                <button id="copy-analyze-button">Copy & Analyze New Prompt</button>
            `;

            // Update color palette for refined prompt
            updateColorPalette(refinedPrompt, 'refined-prompt-section');

            document.getElementById('copy-analyze-button').addEventListener('click', () => {
                promptInput.value = refinedPrompt;
                updateColorPalette(refinedPrompt, 'prompt-section');
                analyzeButton.click();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
            
            const refinedPromptTextarea = document.getElementById('refined-prompt-output');
            refinedPromptTextarea.addEventListener('click', () => {
                refinedPromptTextarea.select();
            });

            // Add input listener for refined prompt textarea
            refinedPromptTextarea.addEventListener('input', () => {
                updateColorPalette(refinedPromptTextarea.value, 'refined-prompt-section');
            });

        } catch (error) {
            console.error('Error refining prompt:', error);
            refinedPromptContainer.innerHTML = `<p style="color: #e43f5a;">An error occurred while refining the prompt. Please try again.</p>`;
        }
    });

    // Set a default prompt for demonstration
    promptInput.value = `You are a senior living magazine columnist known for your warm, empathetic, and deeply knowledgeable advice on enriching the lives of retirees. Your editor has assigned you to write an engaging and informative article of 800-1000 words about the benefits of dog ownership for senior citizens. The article should be written in clear, accessible language, formatted with subheadings to improve readability, and maintain a positive and encouraging tone throughout, emphasizing the joys and companionship that dogs bring to the lives of seniors.

To achieve this, the article should:

1.  Detail at least three distinct physical health benefits, such as increased cardiovascular health due to regular walks and improved mobility. Provide supporting data or anecdotal examples where possible. For instance, discuss how daily walks, even short ones, can help maintain joint flexibility and improve balance, reducing the risk of falls, a common concern for seniors. Explain the reasoning: Regular physical activity is crucial for maintaining health and independence in later years.

2.  Elaborate on the mental and emotional health benefits, including reduced feelings of loneliness and depression, and increased cognitive function through the responsibility of caring for a pet. Include at least one short, heartwarming story illustrating this. For example, narrate the story of a senior who, after losing their spouse, found renewed purpose and joy in caring for a rescue dog, leading to increased social interaction and a brighter outlook on life. The reasoning here is that companionship combats social isolation.

3.  Offer practical advice for seniors considering dog ownership, addressing concerns like choosing the right breed and size of dog based on their physical capabilities, managing costs associated with pet care, and accessing local resources for senior pet owners. Explain why each piece of advice is important; for example, advise on selecting breeds known for their gentle temperament and lower exercise needs, like a Cavalier King Charles Spaniel or a Greyhound. The reasoning: Matching the dog's needs to the senior's abilities is key for a successful partnership.

4.  Incorporate elements similar to the following example article outline and paragraph examples to ensure appropriate tone and structure:

    **Headline:** A Dog's Love: The Perfect Companion for Your Golden Years

    **Introduction:** (Warm, inviting tone) Briefly introduce the joys of dog ownership and its particular relevance for seniors.
    *Example Paragraph:* "In our golden years, companionship becomes even more precious. And what better companion than a furry friend whose love is as boundless as their enthusiasm for a walk in the park? Dogs offer seniors a unique blend of joy, purpose, and well-being."

    **Physical Health Benefits:**
        *   Subheading: "Walking Towards Wellness: How Dogs Keep Seniors Active"
            *   Discuss cardiovascular benefits.
            *Example Paragraph:* "Daily walks with your canine companion aren't just enjoyable; they're a gentle workout for your heart. Studies show that dog owners often have lower blood pressure and a reduced risk of cardiovascular disease. "
            *   Discuss mobility and fall prevention.
            *Example Paragraph:* "The simple act of walking a dog can significantly improve joint flexibility and balance. These improvements can be a game-changer in preventing falls, helping you maintain your independence and confidence."
        *   Subheading: "Beyond the Walk: Other Physical Perks of Dog Ownership"
            *   Discuss improved fine motor skills from grooming.
            *Example Paragraph:* "Grooming your dog, from brushing their coat to giving them a gentle massage, isn't just about keeping them looking their best. These activities can also enhance your fine motor skills and hand-eye coordination, keeping your hands nimble and active."

    **Mental and Emotional Health Benefits:**
        *   Subheading: "A Furry Friend, A Happy Heart: Combating Loneliness"
            *   Share a heartwarming story of a senior finding companionship with a dog.
            *Example Paragraph:* "Consider the story of Mrs. Eleanor, who, after the passing of her husband, found solace in a small terrier named Sparky. Sparky wasn't just a pet; he was a reason to get up in the morning, a confidant, and a bridge to new friendships at the dog park. Her family says Sparky brought back the twinkle in her eyes."
        *   Subheading: "More Than Just a Pet: The Cognitive Boost of Dog Ownership"
            *   Discuss how caring for a dog can improve cognitive function.
            *Example Paragraph:* "The responsibility of caring for a dog – remembering feeding times, vet appointments, and training – provides a mental workout that can help keep your mind sharp. This routine and engagement are valuable tools in maintaining cognitive health."

    **Practical Considerations:**
        *   Subheading: "Choosing the Right Pup: Finding the Perfect Match"
            *   Advice on breed selection based on activity level and temperament.
            *Example Paragraph:* "When choosing a dog, consider your own activity level and physical capabilities. A high-energy breed like a Border Collie might be overwhelming, while a more relaxed breed like a Cavalier King Charles Spaniel or a Greyhound could be the perfect fit."
        *   Subheading: "Budgeting for Your Best Friend: Managing Pet Care Costs"
            *   Tips on affordable pet care options.
            *Example Paragraph:* "Pet ownership doesn't have to break the bank. Look into pet insurance, explore generic medication options, and consider adopting from a shelter, where initial costs are often lower."
        *   Subheading: "Local Resources: Support for Senior Pet Owners"
            *   Information on local organizations and services.
            *Example Paragraph:* "Many communities offer resources specifically for senior pet owners, such as discounted veterinary care, pet food banks, and volunteer dog walkers. Contact your local senior center or humane society to learn more."

    **Conclusion:** (Positive, encouraging tone) Reiterate the benefits of dog ownership and encourage seniors to consider adopting a dog, highlighting the reciprocal love and companionship they will receive.
    *Example Paragraph:* "Opening your heart and home to a dog can be one of the most rewarding decisions you make in your golden years. The unconditional love, the joyful companionship, and the numerous health benefits create a bond that enriches both your lives. Consider taking the leap – a wagging tail and a wet nose might be just what you need!"
    `;
});