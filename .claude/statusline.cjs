#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Read JSON from stdin
let inputData = '';

process.stdin.on('data', (chunk) => {
  inputData += chunk;
});

process.stdin.on('end', () => {
  try {
    const data = JSON.parse(inputData);

    // Extract data
    const projectName = path.basename(data.workspace.current_dir);
    const modelName = data.model.display_name;
    const sessionId = data.session_id;

    // Calculate cost (pricing per model)
    let cost = 0;
    const modelId = data.model.id;
    const totalInput = data.context_window.total_input_tokens || 0;
    const totalOutput = data.context_window.total_output_tokens || 0;

    // Pricing per 1M tokens (as of January 2025)
    const pricing = {
      'claude-opus-4-5-20251101': { input: 15, output: 75 },
      'claude-sonnet-4-5-20250929': { input: 3, output: 15 },
      'claude-sonnet-3-5-20241022': { input: 3, output: 15 },
      'claude-sonnet-3-5-20240620': { input: 3, output: 15 },
      'claude-3-5-haiku-20241022': { input: 1, output: 5 },
      'claude-3-opus-20240229': { input: 15, output: 75 },
      'claude-3-sonnet-20240229': { input: 3, output: 15 },
      'claude-3-haiku-20240307': { input: 0.25, output: 1.25 }
    };

    const prices = pricing[modelId] || { input: 3, output: 15 }; // Default to Sonnet pricing
    cost = (totalInput / 1000000 * prices.input) + (totalOutput / 1000000 * prices.output);

    // Calculate context usage percentage
    let contextPercent = 0;
    let trafficLight = '🟢';

    if (data.context_window.current_usage && data.context_window.current_usage !== null) {
      const usage = data.context_window.current_usage;
      const currentTokens = usage.input_tokens +
                           (usage.cache_creation_input_tokens || 0) +
                           (usage.cache_read_input_tokens || 0);
      const contextWindowSize = data.context_window.context_window_size;

      contextPercent = Math.round((currentTokens / contextWindowSize) * 100);

      // Traffic light logic
      if (contextPercent >= 90) {
        trafficLight = '🔴';
      } else if (contextPercent >= 70) {
        trafficLight = '🟡';
      }
    }

    // Generate progress bar (10 segments)
    const totalBars = 10;
    const filledBars = Math.round((contextPercent / 100) * totalBars);
    const emptyBars = totalBars - filledBars;
    const progressBar = '▰'.repeat(filledBars) + '▱'.repeat(emptyBars);

    // Format output
    const contextStr = data.context_window.current_usage ? `${contextPercent}%` : 'N/A';
    const output = `${projectName} | ${modelName} | ${contextStr}`;

    process.stdout.write(output);
  } catch (error) {
    // Fallback output on error
    process.stdout.write('project | Claude | N/A');
  }
});

process.stdin.resume();
