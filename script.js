document.addEventListener('DOMContentLoaded', () => {
    const promptInput = document.getElementById('prompt-input');
    const analyzeButton = document.getElementById('analyze-button');
    const resultsSection = document.getElementById('results-section');
    const loader = document.getElementById('loader');
    const analysisOutput = document.getElementById('analysis-output');

    const systemPrompt = `You are a world-class prompt engineering expert. Your task is to analyze a user's prompt and score it from F (very poor) to A (excellent).

Your analysis must be based on the following four key principles:
1.  **Specific and Detailed**: Is the prompt specific, detailed, and clear? Does it avoid vagueness? Does it include context, constraints, and desired output format/length?
2.  **Uses Examples**: Does the prompt strategically use examples to demonstrate the desired output style, format, or content?
3.  **Breaks Down Complexity**: For complex tasks, does the prompt break the problem down into smaller, manageable steps or provide a clear reasoning process?
4.  **Creative Approaches**: Does the prompt use creative techniques like role-playing ('Act as...'), constraints, or structured formats to guide the AI?

Respond ONLY with a JSON object following this exact schema. Do not include any other text, markdown, or explanations.

{
  "analysis": [
    {
      "principle": "Specific and Detailed",
      "applies": true,
      "feedback": "Concise feedback on this principle."
    },
    {
      "principle": "Uses Examples",
      "applies": false,
      "feedback": "Concise feedback on this principle."
    },
    {
      "principle": "Breaks Down Complexity",
      "applies": false,
      "feedback": "Concise feedback on this principle."
    },
    {
      "principle": "Creative Approaches",
      "applies": false,
      "feedback": "Concise feedback on this principle."
    }
  ],
  "score": "B",
  "summary": "A brief, one-sentence summary of the evaluation and the single most important tip for improvement."
}`;

    analyzeButton.addEventListener('click', async () => {
        const userPrompt = promptInput.value.trim();
        if (!userPrompt) {
            resultsSection.classList.remove('hidden');
            loader.classList.add('hidden');
            analysisOutput.classList.remove('hidden');
            analysisOutput.innerHTML = `<p>Please enter a prompt to analyze.</p>`;
            return;
        }

        resultsSection.classList.remove('hidden');
        loader.classList.remove('hidden');
        analysisOutput.classList.add('hidden');

        try {
            const completion = await websim.chat.completions.create({
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: userPrompt },
                ],
                json: true,
            });

            const result = JSON.parse(completion.content);
            displayResults(result);

        } catch (error) {
            console.error('Error analyzing prompt:', error);
            analysisOutput.innerHTML = `<p style="color: #e43f5a;">An error occurred while analyzing the prompt. This can happen with very complex or unusual prompts. Please try again with a different prompt.</p>`;
        } finally {
            loader.classList.add('hidden');
            analysisOutput.classList.remove('hidden');
        }
    });

    function displayResults(data) {
        if (!data || !data.analysis || !data.score || !data.summary) {
             analysisOutput.innerHTML = `<p style="color: #e43f5a;">The AI returned an unexpected response format. Please try again.</p>`;
             return;
        }

        let scoreColor = '#e43f5a'; // Red for F/D
        if (data.score === 'A' || data.score === 'B') {
            scoreColor = '#2ecc71'; // Green for A/B
        } else if (data.score === 'C') {
            scoreColor = '#f1c40f'; // Yellow for C
        }

        let html = `
            <div class="score-card">
                <div class="score" style="color: ${scoreColor};">${data.score}</div>
                <p class="summary">${data.summary}</p>
            </div>
        `;

        data.analysis.forEach(item => {
            const icon = item.applies ? '✅' : '❌';
            const iconColor = item.applies ? '#2ecc71' : '#e43f5a';
            html += `
                <div class="analysis-item">
                    <h3><span class="icon" style="color: ${iconColor};">${icon}</span> ${item.principle}</h3>
                    <p>${item.feedback}</p>
                </div>
            `;
        });
        
        analysisOutput.innerHTML = html;
    }
    
    // Set a default prompt for demonstration
    promptInput.value = "Write me a blog post about the benefits of remote work. It should be about 500 words and have a friendly, encouraging tone. Include a section on productivity and another on work-life balance.";
});

