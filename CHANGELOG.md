# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.0] - 2026-12-27

### Added
- **api:** Regenerate schemas
- **api:** Add loader options and stream flag to generated schemas
- **config:** Finalize sound, bank, routing, and `CLI` priority contracts
- **debug:** Adopt `Figma` tokens, `Medeo` font, and `Phosphor` icons

### Fixed
- **config:** Resolve music fsm, stream loop, and bus gain contract gaps
- **config:** Resolve configuration, validation, and runtime drift
- **debug:** Escape ampersands in inspector jsx headings
## [0.3.0] - 2026-10-18

### Breaking changes
- **loader:** The `audio.streams` API (`audio.streams.load()`, `audio.streams.unload()`) has been removed from `IAudioEngine`.

### Added
- **loader:** Unify stream manifest loading into bank management
- **loader:** Implement `SSRF` protection for `AudioBufferLoader`

### Changed
- **bus-system:** Refactor audio bus system update logic
- **bus-system:** Refactor `AudioBus` recalculation logic
- **facade:** Decompose `AudioEngine.init` into focused subsystem
- **mixer:** Extract bus config and send transition helpers
- **nodes:** Simplify flow and reduce complexity in `StreamNode`
- **orchestration:** Flatten transition control flow in `Sequencer`
- **orchestration:** Extract telemetry logger and restore cohesion
- **orchestration:** Refactor sequencer target time calculation
- **orchestration:** Decompose `Sequencer` to reduce complexity
- **router:** Flatten stop() control flow
- **voices:** Decompose `SoundController` play and virtualization
- Revert "Keep the Why: migrate context/ from schema 0.11.0 to 0.19.0"
- Keep the Why: migrate context/ from schema 0.11.0 to 0.19.0

### Fixed
- **debug:** Improve voice counting and display logic
## [0.2.2] - 2026-09-29

### Changed
- Extract debugger package and standardize workspace metadata
## [0.1.0] - 2026-09-28

### Added
- **api:** Add ai integration tools and schema capabilities
- **api:** Add cli aot asset processing and memory tools in mcp
- **api:** Introduce mcp resources, tools, and debug prompt
- **api:** Introduce mcp server for engine telemetry and control
- **api:** Introduce `SceneGridRegistry` for type-safe api autocomplete
- **architecture:** Implement result monad and degradation policies
- **architecture:** Integrate `keep-the-why` skill for project context
- **architecture:** Introduce tick divider for deterministic scheduling
- **architecture:** Introduce sharedworker for inspector-engine sync
- **build:** Introduce 'mcp-apps-builder' skill
- **build:** Introduce cli asset pipeline for aot audio processing
- **build:** Configure library exports for index and debug
- **build:** Add `moduleDetection`: force to tsconfig
- **build:** Migrate from webpack to vite for library and demo builds
- **bus-adapter:** Expose base bus config and improve snapshot handling
- **bus-adapter:** Bind `RTPC` config to buses on init
- **bus-adapter:** Improve filter handling and config immutability
- **bus-adapter:** Refactor sidechain and routing in `AudioBusSystem`
- **bus-system:** Expose bus gain and sidechain information
- **bus-system:** Refactor `AudioBus`
- **bus-system:** Integrate audio bus system with engine ticker
- **ci:** Add openspec agent workflow and project configuration
- **config:** Add `scenegrid-mcp` command for direct server execution
- **config:** Add repowise usage rules and guidelines for agents
- **config:** Introduce `apply` skill and enhance agent workflows
- **config:** Update 'openspec' agent workflow and skill configurations
- **config:** Configure 'logical-thinking-process' skill for ai agents
- **config:** Migrate to oxlint and oxfmt for linting and formatting
- **core:** Add `statechange` listener and improve spatial warnings
- **core:** Add routing cycle detection to `ConsistencyChecker`
- **core:** Improve `ConsistencyChecker` with enhanced `RTPC` validation
- **core:** Enhance `SidechainDucker` with clipping, improved graph restoration
- **core:** Add cooldown mechanism to `play` method
- **core:** Initial commit with WebAudio engine setup
- **culling:** Introduce hysteresis for voice culling decisions
- **culling:** Introduce `CullingContextProvider` for context injection
- **debug:** Add interactive music sequencer controls to inspector
- **debug:** Add what-if simulator to inspector app
- **debug:** Add inspector debug api and command integration
- **debug:** Add engine config consistency reporting and inspector ui
- **debug:** Add node inspector for detailed bus and playback states
- **debug:** Highlight mixer snapshot changes in logs
- **debug:** Add telemetry for mixer snapshot changes
- **debug:** Add timeline scrubbing and inspection
- **debug:** Update inspector `UI` with new theme and styling
- **debug:** Implement audio graph visualization
- **debug:** Add voice list to profiler and debug panel
- **debug:** Add voice meter widget to profiler
- **debug:** Decouple debug ui initialization and attach logic
- **debug:** Improve `RTPC` `UI` synchronization and polling
- **debug:** Use `analyzerTapNode` for bus analysis
- **debug:** Add `AudioProfiler` for performance metrics and bus visualization
- **deps:** Update dependencies and vite configs
- **domain:** Validate action tags and `cancel_pending` type
- **domain:** Implement hysteresis for conditions and switch policies
- **domain:** Extract condition evaluation logic to dedicated evaluator
- **domain:** Add delay, probability, and conditional logic to actions
- **domain:** Add event map consistency checks
- **domain:** Implement switch sound type and validation
- **domain:** Enhance container sound playback and validation
- **domain:** Add consistency check for multiplicative vetoes
- **domain:** Add ghost ducking risk validation
- **domain:** Extract variation application to dedicated resolver
- **dsp:** Improve ducker and limiter processor efficiency
- **events:** Add nested event triggering and validation
- **events:** Integrate sequencer and mixer actions into orchestrator
- **events:** Implement event orchestrator and router integration
- **examples:** Move assets to raw-assets, update `.gitignore`
- **examples:** Add music fsm and smart loop demonstration
- **examples:** Add loading spinner and start message to demo
- **examples:** Enhance `AudioEngine` demo with event-driven lifecycle
- **facade:** Introduce `IAudioEngine` interface and implement it
- **facade:** Add `soundId` and eventmap types to index
- **facade:** Refactor tests to use standardized-audio-context-mock
- **facade:** Implement pause/resume logic
- **facade:** Implement hot module replacement for audio configuration
- **facade:** Add `IRTPCManifest` and `GameParamId` types
- **facade:** Introduce instance rtpc binding
- **facade:** Introduce engine ticker for scheduling and orchestration
- **facade:** Expose debug pools and layer stack
- **facade:** Integrate comprehensive event system across `AudioEngine`
- **facade:** Introduce `EngineEventDispatcher` and event typings
- **facade:** Add strict validation option to `AudioEngine.init`
- **facade:** Integrate `RTPCManifest` into `AudioEngine` with initialization support
- **facade:** Introduce explicit mixer state and modifier api
- **facade:** Added priority exporting into facade
- **helpers:** Improve rtpc curve evaluation logic
- **helpers:** Add typed object utility functions
- **helpers:** Add `DeepReadonly` utility type
- **infra:** Implement live bridge for remote telemetry synchronization
- **infra:** Add chunked audio streaming pipeline
- **infra:** Introduce `WorkletLoader` for robust `AudioWorklet` loading
- **infra:** Replace raf with engine ticker for automation batching
- **infra:** Add panner configuration to sound instances after rebind
- **interfaces:** Add readonly to `ConsistencyChecker`
- **interfaces:** Add branded types for snapshot and layer `IDs`
- **interfaces:** Add method to get default gain of an audio bus
- **interfaces:** Add `IEngineTicker` port
- **loader:** Introduce ram quota manager with lru eviction
- **loader:** Introduce pooled lifecycle events for telemetry
- **loader:** Implement bank loading and unloading system
- **loader:** Refactor sound instance routing and sidechain logic
- **loader:** Implement virtual voice auto-end and preserve sidechains
- **loader:** Add dummy buffer fallback for failed audio loads
- **loader:** Add `loadBatch` for async batch `AudioBuffer` loading
- **managers:** Extract handler creation in `InstanceRTPCBinder`
- **managers:** Use `isDefined` guard for sources check
- **managers:** Decouple container playback logic from state management
- **math:** Introduce seeded prng for deterministic variations
- **mixer:** Use branded types and remove async from `clearLayer`
- **mixer:** Use branded types for layer and bus ids
- **mixer:** Make `MixerCoordinator` methods synchronous
- **mixer:** Improve mixer state transition logic
- **mixer:** Add initialization state to optimize transitions
- **mixer:** Implement gain multiplication and clamping
- **nodes:** Introduce panner and filter caching and mutation
- **nodes:** Introduce zero-allocation node chain with filter pooling
- **orchestration:** Add event action tagging and pending cancellation
- **orchestration:** Implement interactive music conductor
- **orchestration:** Add `getNextDivisionTime` to `AudioGrid`
- **orchestration:** Implement ppqn timing and advanced quantization
- **orchestration:** Implement scatterer sound type
- **orchestration:** Add quantizable stinger playback
- **orchestration:** Add `offsetMode` to transitions and magnets
- **orchestration:** Implement smart loop transition policy and magnets
- **orchestration:** Add pre-entry and tail duration to regions
- **orchestration:** Simplify sequencer state management and scheduling
- **registry:** Add branded `SoundId` type to `SoundRegistry`
- **registry:** Use branded types for sound registry
- **router:** Add crossfade for playback instances
- **rtpc:** Decouple tick processing from interval in `RTPCManager`
- **rtpc:** Enhance `RTPC` handling with presets, interpolation, and tests
- **scheduling:** Refactor tickable entities to implement `ITickable`
- **scheduling:** Add `ITickable` interface and refactor `EngineTicker`
- **scheduling:** Introduce `EngineTicker` for scheduled tasks
- **shared:** Add 'ConcurrencyThrottler' for controlled async task
- **shared:** Implement time branded types and `TimeMath` utility
- **shared:** Add global type declaration for worklet imports
- **telemetry:** Add bus snapshotting and manifest dispatch
- **telemetry:** Use `BroadcastTelemetryTransport` for telemetry
- **telemetry:** Introduce cycle pools for telemetry objects
- **telemetry:** Improve sound acquisition error handling and telemetry
- **telemetry:** Implement telemetry dispatcher and snapshotter
- **tests:** Support batched telemetry packets
- **types:** Add `AudioParameterKeys` utility type
- **voices:** Add micro-fade-out to sound instance stop
- **voices:** Introduce routing and gain param to `SoundInstance`
- **voices:** Add scheduling delay for devirtualization
- **voices:** Add event emitter for released sound instances
- **voices:** Implement zero-allocation and fix virtualization

### Changed
- **app:** Refine api schema and test mocks
- **architecture:** Rename package from @scenegrid to @scene-grid
- **architecture:** Decouple `inspector` from `engine` using proxy
- **architecture:** Isolate domain from web audio infrastructure
- **architecture:** Reorganize project into hexagonal structure
- **automation:** Use named constants for automation engine
- **automation:** Reuse curve buffers to reduce memory allocation
- **build:** Sort generated manifests and add newlines
- **bus-adapter:** Move bus system rtpc to pull model
- **bus-system:** Replace `update` method with `coldStart`
- **bus-system:** Improve `createSidechain` lifecycle management
- **bus-system:** Unify parameter updates and optimize rtpc handling
- **config:** Modernize vite config for path resolution
- **core:** Improve `UnlockManager` unlock logic and tests
- **core:** Fix import order in `SidechainDucker.ts` for clarity
- **core:** Centralize null/undefined checks with guards
- **core:** Migrate to `TypeScript` 6.0 and `ESM` imports
- **culling:** Split `VoiceCullingSystem` into domain and infa parts
- **debug:** Display infinite ram quota in inspector
- **debug:** Update rtpc panel for new rtpc manager api
- **debug:** Reorganize visualizers and related infrastructure
- **debug:** Replace `push` with `setState` for snapshot activation
- **examples:** Cast snapshots to `ISnapshots` interface
- **facade:** Enhance type safety and decouple router
- **infra:** Rename processors and reorganize paths
- **interfaces:** Relocate branded types to shared layer
- **interfaces:** Relocate branded types to shared layer
- **interfaces:** Use branded type for rtpc game parameters
- **interfaces:** Make domain and kernel ports readonly
- **interfaces:** Unify sound configs and improve unconfigured sound handling
- **interfaces:** Update snapshots interface
- **interfaces:** Centralize manager interfaces and enums
- **interfaces:** Update audio engine configuration types
- **loader:** Update import path for `ISoundController`
- **loader:** Centralize mime type mapping in `AudioBufferLoader`
- **managers:** Migrate instance rtpc binder to data-oriented polling
- **managers:** Use private readonly for constructor params
- **managers:** Align consistency checker test with domain payload
- **managers:** Optimize parameter updates with batched event emission
- **mixer:** Enforce deep immutability for mixer states & snapshots
- **mixer:** Enforce deep readonly and branded busids
- **mixer:** Rename mixer state manager to transition engine
- **orchestration:** Use branded type for region identifiers
- **orchestration:** Rename manager to sequencer and use ticker
- **plugins:** Move dsp adapters from core to webaudio-core
- **router:** Inject instance rtpc binder into audio router
- **router:** Use explicit guards and mutable options for variation
- **router:** Update `AudioRouter` tests for new `BusSystem`
- **rtpc:** Migrate manager to zero-allocation pull model
- **rtpc:** Optimize parameter management with indexed arrays
- **scheduling:** Migrate to absolute time and fix pool races
- **scheduling:** Optimize `Scheduler` with slot-based approach
- **telemetry:** Unify time retrieval for cooldown and telemetry
- **types:** Apply branded types, fix imports, resolve circular deps
- **types:** Enhance typing and consistency
- **validation:** Decompose `ConsistencyChecker`
- **voices:** Adjust start times in `SoundInstance` tests

### Fixed
- **bus-system:** Update consistency checker for cheching bus config
- **dsp:** Improve sidechain ducker disconnection and lifecycle
- **examples:** Adjust html doctype declaration and add favicon link
- **facade:** Automate sidechain creation via bus config
- **infra:** Prevent events on disposed instances and improve ticker
- **mixer:** Use bus default gain for gains during transition
- **orchestration:** Improve scheduling precision and transition handling
- **scheduling:** Use modulo for accumulator reset in `EngineTicker`
- **test:** Adjust `CullingRunner` and telemetry bus data expectations
- **voices:** Improve stop and cancel for virtual/paused instances
- **voices:** Adjust start and stop 'when' parameter handling

### Removed
- **bus-adapter:** Remove unused `connectNodeToBus` method
- **core:** Remove local `clamp` helper and centralize in `@webaudio-core`
- **examples:** Remove unused properties from snapshot example
- **lint:** Remove redundant type assertions and reorder imports
- **mixer:** Remove promise from snapshot activation and recompute
- **mixer:** Remove sidechain property and update transition logic
- **registry:** Remove `hasPanner` property from `SoundDescriptor`
- **router:** Remove unused `busSystem` dependency from `AudioRouter`
- **scheduling:** Remove timer logic from `CullingRunner`
- **types:** Remove unused types and internal re-exports from engine
- **types:** Remove redundant `IAudioWorkletProcessor` interface
