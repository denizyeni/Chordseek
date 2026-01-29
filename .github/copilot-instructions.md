<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# JAMBUDDY Chrome Extension Development

JAMBUDDY is a Chrome extension that displays real-time guitar chords for YouTube videos.

## Project Overview
- Chrome extension using Manifest V3
- YouTube video integration for chord overlay
- Real-time chord progression display
- Guitar chord diagrams
- Custom chord detection algorithm (in development)

## Development Guidelines
- Focus on Chrome Manifest V3 best practices
- Implement content scripts for YouTube integration
- Use service workers for background processing
- Ensure responsive chord overlay UI
- Prioritize performance and user experience
- Prepare architecture for custom chord detection algorithm

## Features to Implement
1. YouTube video detection and metadata extraction
2. Custom chord detection algorithm (upcoming)
3. Real-time chord synchronization with video playback
4. Guitar chord diagram display
5. User customization options

## Code Structure
- manifest.json: Extension configuration
- background.js: Service worker for chord detection
- content.js: YouTube page integration
- youtube-integration.js: Video event handling
- chord-display.js: Overlay UI and timing
- styles/: CSS for chord overlay
- assets/: Icons and chord diagrams

## Current Development Phase
- API integrations removed
- Preparing for custom chord detection algorithm implementation
- Mock chord data used for testing UI and synchronization