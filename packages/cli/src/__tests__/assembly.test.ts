import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockFs = vi.hoisted(() => ({
    existsSync: vi.fn().mockReturnValue(true),
    mkdirSync: vi.fn(),
    readdirSync: vi.fn().mockReturnValue(['dummy.wav']),
    writeFileSync: vi.fn(),
    readFileSync: vi.fn().mockReturnValue('{}'),
    createReadStream: vi.fn()
}));

const mockValidate = vi.hoisted(() => vi.fn());

vi.mock('../pcm.js', () => ({
    extractMetadata: vi.fn().mockResolvedValue({ durationSec: 10, channels: 2, sampleRate: 44100 }),
    calculatePCMSize: vi.fn().mockReturnValue(20.0)
}));

vi.mock('../ladder.js', () => ({
    generateCodecLadder: vi
        .fn()
        .mockImplementation(
            async (inputPath: string, _dir: string, baseUrl: string, _c: number, hashSuffix: string = '') => {
                const basename = require('node:path').basename(inputPath, require('node:path').extname(inputPath));
                return { url: { webm: `${baseUrl}/${basename}${hashSuffix}.webm` } };
            }
        )
}));

vi.mock('../stream.js', () => ({
    generateChunkedStream: vi
        .fn()
        .mockImplementation(
            async (
                inputPath: string,
                _dir: string,
                baseUrl: string,
                _dur: number,
                _sr: number,
                hashSuffix: string = '',
                isLooping: boolean = false
            ) => {
                const basename = require('node:path').basename(inputPath, require('node:path').extname(inputPath));
                return { isLooping, chunks: [{ url: `${baseUrl}/${basename}${hashSuffix}_000.ogg` }] };
            }
        )
}));

vi.mock('node:fs', () => ({
    default: mockFs
}));

vi.mock('@scene-grid/engine', () => ({
    ConsistencyChecker: {
        validate: (...args: any[]) => mockValidate(...args)
    }
}));

import * as pcmModule from '../pcm.js';
import { parseAliasEntry, processAssets, prepareAliases } from '../pipeline.js';

const DEFAULT_PROCESS_OPTS = {
    inputDir: 'input',
    outputDir: 'output',
    manifestsDir: 'manifests',
    baseUrl: '/assets',
    quotaMb: 50.0,
    streamRules: [] as string[],
    streamExclusions: [] as string[],
    streamPriority: 'high' as const,
    hash: false
};

describe('Pipeline Assembly', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockFs.existsSync.mockReturnValue(true);
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);
        mockFs.readFileSync.mockReturnValue('{}');
        mockValidate.mockReturnValue([true, { errors: [], warnings: [] }]);
        vi.spyOn(console, 'log').mockImplementation(() => {});
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('processes assets and writes audio-sizes.json and sound-manifest.json', async () => {
        mockFs.readdirSync.mockReturnValue([
            'dummy2.mp3',
            'dummy3.ogg',
            'dummy6.m4a',
            'dummy4.flac',
            'dummy1.wav',
            'dummy5.aiff'
        ]);

        await processAssets(DEFAULT_PROCESS_OPTS);

        expect(mockFs.writeFileSync).toHaveBeenCalledTimes(2);

        // Assert sorting, contents, and newline at EOF
        const sizesJsonStr = mockFs.writeFileSync.mock.calls[0][1];
        expect(sizesJsonStr).toMatch(/\n$/);
        // Keys must be alphabetically sorted
        expect(sizesJsonStr.indexOf('dummy1')).toBeLessThan(sizesJsonStr.indexOf('dummy2'));
        expect(sizesJsonStr.indexOf('dummy2')).toBeLessThan(sizesJsonStr.indexOf('dummy3'));

        const sizesJson = JSON.parse(sizesJsonStr);
        expect(sizesJson).toEqual({
            dummy1: 20,
            dummy2: 20,
            dummy3: 20,
            dummy4: 20,
            dummy5: 20,
            dummy6: 20
        });

        const manifestJsonStr = mockFs.writeFileSync.mock.calls[1][1];
        expect(manifestJsonStr).toMatch(/\n$/);
        const manifestJson = JSON.parse(manifestJsonStr);
        expect(manifestJson.dummy1.isStream).toBeUndefined();

        const payload = mockValidate.mock.calls[0][0];
        expect(payload.manifest.dummy1.priority).toBe('low');
        expect(payload.manifest.dummy1.isStream).toBeUndefined();

        expect(mockValidate).toHaveBeenCalledWith(
            expect.objectContaining({
                precalculatedSizes: {
                    dummy1: 20,
                    dummy2: 20,
                    dummy3: 20,
                    dummy4: 20,
                    dummy5: 20,
                    dummy6: 20
                },
                ramQuotaMb: 50.0,
                buses: { master: { gain: 1 } },
                banks: {
                    main: {
                        id: 'main',
                        sounds: ['dummy1', 'dummy2', 'dummy3', 'dummy4', 'dummy5', 'dummy6']
                    }
                }
            }),
            { isReturnWithReport: true }
        );

        expect(mockFs.mkdirSync).not.toHaveBeenCalled();
    });

    it('warns when ConsistencyChecker reports errors', async () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        (pcmModule.calculatePCMSize as ReturnType<typeof vi.fn>).mockReturnValueOnce(14.0);
        mockValidate.mockReturnValueOnce([false, { errors: ['Quota breached'], warnings: [] }]);

        await processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0 });

        expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Consistency Check reported errors'));
    });

    it('logs Consistency Check Passed when validation succeeds', async () => {
        await processAssets(DEFAULT_PROCESS_OPTS);
        expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Consistency Check Passed'));
    });

    it('creates outputDir when it does not exist', async () => {
        mockFs.existsSync.mockImplementation((p: string) => p !== 'output');

        await processAssets(DEFAULT_PROCESS_OPTS);

        expect(mockFs.mkdirSync).toHaveBeenCalledWith('output', { recursive: true });
    });

    it('creates manifestsDir when it does not exist', async () => {
        mockFs.existsSync.mockImplementation((p: string) => p !== 'manifests');

        await processAssets(DEFAULT_PROCESS_OPTS);

        expect(mockFs.mkdirSync).toHaveBeenCalledWith('manifests', { recursive: true });
    });

    it('loads aliases file and maps physical names to logical IDs when file exists', async () => {
        const aliasMap = { placeholder1: 'dummy' };
        mockFs.readFileSync.mockReturnValue(JSON.stringify(aliasMap));
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        await processAssets({ ...DEFAULT_PROCESS_OPTS, aliases: 'aliases.json' });

        expect(mockFs.readFileSync).toHaveBeenCalledWith('aliases.json', 'utf-8');

        const manifestContent = JSON.parse(mockFs.writeFileSync.mock.calls[1][1]);
        expect(Object.keys(manifestContent)).toContain('placeholder1');
        expect(manifestContent['placeholder1'].url).toEqual(['/assets/dummy.webm']);

        expect(mockValidate).toHaveBeenCalledWith(
            expect.objectContaining({
                soundMap: {
                    placeholder1: { busId: 'master' }
                }
            }),
            expect.anything()
        );
    });

    it('supports multiple logical IDs mapped to the same physical file', async () => {
        const aliasMap = { sound_a: 'dummy', sound_b: 'dummy' };
        mockFs.readFileSync.mockReturnValue(JSON.stringify(aliasMap));
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        await processAssets({ ...DEFAULT_PROCESS_OPTS, aliases: 'aliases.json' });

        const soundManifestCall = mockFs.writeFileSync.mock.calls.find((c: any[]) =>
            String(c[0]).includes('sound-manifest')
        );
        const manifestContent = JSON.parse(soundManifestCall![1] as string);
        expect(Object.keys(manifestContent)).toContain('sound_a');
        expect(Object.keys(manifestContent)).toContain('sound_b');
    });

    it('logs warning when aliases file is specified but not found', async () => {
        mockFs.existsSync.mockImplementation((p: string) => !p.includes('aliases'));
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        await processAssets({ ...DEFAULT_PROCESS_OPTS, aliases: 'missing-aliases.json' });

        expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Aliases file not found'));
    });

    it('routes to chunk strategy when PCM size exceeds quota', async () => {
        (pcmModule.calculatePCMSize as ReturnType<typeof vi.fn>).mockReturnValue(20.0);
        const { generateChunkedStream } = await import('../stream.js');
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        await processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0 });

        expect(generateChunkedStream).toHaveBeenCalled();

        const payload = mockValidate.mock.calls[0][0];
        expect(payload.precalculatedSizes).toEqual({});
        expect(payload.manifest.dummy.url).toEqual('/assets/dummy.json');
        expect(payload.manifest.dummy.isStream).toBe(true);

        const soundManifestCall = mockFs.writeFileSync.mock.calls.find((c: any[]) =>
            String(c[0]).includes('sound-manifest')
        );
        const manifestContent = JSON.parse(soundManifestCall![1] as string);
        expect(manifestContent.dummy.isStream).toBe(true);

        expect(mockFs.writeFileSync).toHaveBeenCalledWith(
            expect.stringMatching(/dummy\.json$/),
            expect.stringMatching(/\n$/)
        );
    });

    it('routes to ladder strategy when PCM size is below quota', async () => {
        (pcmModule.calculatePCMSize as ReturnType<typeof vi.fn>).mockReturnValue(5.0);
        const { generateCodecLadder } = await import('../ladder.js');
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        await processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0 });

        expect(generateCodecLadder).toHaveBeenCalled();
    });

    it('strips trailing slash from baseUrl when constructing sound map entries', async () => {
        (pcmModule.calculatePCMSize as ReturnType<typeof vi.fn>).mockReturnValue(20.0);
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        await processAssets({ ...DEFAULT_PROCESS_OPTS, baseUrl: '/assets/', quotaMb: 10.0 });

        const soundManifestCall = mockFs.writeFileSync.mock.calls.find((c: any[]) =>
            String(c[0]).includes('sound-manifest')
        );
        const manifestContent = JSON.parse(soundManifestCall![1] as string);
        const firstEntry = Object.values(manifestContent)[0] as any;
        expect(firstEntry.url).toEqual('/assets/dummy.json');
    });

    it('uses streamPriority low for chunk-routed assets', async () => {
        (pcmModule.calculatePCMSize as ReturnType<typeof vi.fn>).mockReturnValue(20.0);
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        await processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0, streamPriority: 'low' });

        const soundManifestCall = mockFs.writeFileSync.mock.calls.find((c: any[]) =>
            String(c[0]).includes('sound-manifest')
        );
        expect(soundManifestCall).toBeDefined();
        expect(soundManifestCall![1]).toMatch(/\n$/);

        const manifestContent = JSON.parse(soundManifestCall![1] as string);
        const firstEntry = Object.values(manifestContent)[0] as any;
        expect(firstEntry.priority).toBe('low');
    });

    it('appends hash suffix when hash: true', async () => {
        const { EventEmitter } = await import('node:events');
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        mockFs.createReadStream.mockImplementation(() => {
            const fakeStream = new EventEmitter() as any;
            setImmediate(() => {
                fakeStream.emit('data', Buffer.from('audio-data'));
                fakeStream.emit('end');
            });
            return fakeStream;
        });

        await processAssets({ ...DEFAULT_PROCESS_OPTS, hash: true });

        expect(mockValidate).toHaveBeenCalledWith(
            expect.objectContaining({
                precalculatedSizes: {
                    dummy: 20
                }
            }),
            expect.anything()
        );
    });

    it('rejects when createReadStream emits an error', async () => {
        const { EventEmitter } = await import('node:events');
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        mockFs.createReadStream.mockImplementation(() => {
            const fakeStream = new EventEmitter() as any;
            setImmediate(() => {
                fakeStream.emit('error', new Error('disk read failure'));
            });
            return fakeStream;
        });

        const promise = processAssets({ ...DEFAULT_PROCESS_OPTS, hash: true });

        await expect(promise).rejects.toThrow('disk read failure');
    });

    it('preserves per-sound priority from structured alias entries for ladder assets', async () => {
        const aliasMap = {
            hero_explosion: { file: 'dummy', priority: 'high' },
            ambient_tick: { file: 'dummy', priority: 'low' }
        };
        mockFs.readFileSync.mockReturnValue(JSON.stringify(aliasMap));
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        await processAssets({ ...DEFAULT_PROCESS_OPTS, aliases: 'aliases.json' });

        const soundManifestCall = mockFs.writeFileSync.mock.calls.find((c: any[]) =>
            String(c[0]).includes('sound-manifest')
        );
        const manifestContent = JSON.parse(soundManifestCall![1] as string);
        expect(manifestContent.hero_explosion).toEqual({
            url: ['/assets/dummy.webm'],
            priority: 'high'
        });
        expect(manifestContent.ambient_tick).toEqual({
            url: ['/assets/dummy.webm'],
            priority: 'low'
        });

        const payload = mockValidate.mock.calls[0][0];
        expect(payload.manifest.hero_explosion.priority).toBe('high');
        expect(payload.manifest.ambient_tick.priority).toBe('low');
    });

    it('supports mixed shorthand string and structured aliases across repeated CLI runs', async () => {
        const aliasMap = {
            fx_shorthand: 'dummy',
            fx_critical: { file: 'dummy', priority: 'high' }
        };
        mockFs.readFileSync.mockReturnValue(JSON.stringify(aliasMap));
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        await processAssets({ ...DEFAULT_PROCESS_OPTS, aliases: 'aliases.json' });
        await processAssets({ ...DEFAULT_PROCESS_OPTS, aliases: 'aliases.json' });

        const soundManifestCalls = mockFs.writeFileSync.mock.calls.filter((c: any[]) =>
            String(c[0]).includes('sound-manifest')
        );
        expect(soundManifestCalls).toHaveLength(2);
        for (const call of soundManifestCalls) {
            const parsed = JSON.parse(call[1] as string);
            expect(parsed.fx_shorthand).toEqual({ url: ['/assets/dummy.webm'] });
            expect(parsed.fx_critical).toEqual({ url: ['/assets/dummy.webm'], priority: 'high' });
        }

        expect(mockValidate.mock.calls[0][0].manifest.fx_shorthand.priority).toBe('low');
        expect(mockValidate.mock.calls[0][0].manifest.fx_critical.priority).toBe('high');
        expect(mockValidate.mock.calls[1][0].manifest.fx_critical.priority).toBe('high');
    });

    it('rejects invalid alias priority or malformed structured alias entry', async () => {
        mockFs.readdirSync.mockReturnValue(['dummy.wav']);

        mockFs.readFileSync.mockReturnValueOnce(JSON.stringify({ bad_prio: { file: 'dummy', priority: 'urgent' } }));
        await expect(processAssets({ ...DEFAULT_PROCESS_OPTS, aliases: 'aliases.json' })).rejects.toThrow(
            'Invalid alias priority for "bad_prio": expected "high" or "low".'
        );

        mockFs.readFileSync.mockReturnValueOnce(JSON.stringify({ bad_entry: 123 }));
        await expect(processAssets({ ...DEFAULT_PROCESS_OPTS, aliases: 'aliases.json' })).rejects.toThrow(
            'Invalid alias entry for "bad_entry": expected string or { file, priority?, isLooping? }.'
        );

        mockFs.readFileSync.mockReturnValueOnce(JSON.stringify({ blank_string: '   ' }));
        await expect(processAssets({ ...DEFAULT_PROCESS_OPTS, aliases: 'aliases.json' })).rejects.toThrow(
            'Invalid alias entry for "blank_string": physical filename must be a non-empty string.'
        );

        mockFs.readFileSync.mockReturnValueOnce(JSON.stringify({ missing_file: { priority: 'high' } }));
        await expect(processAssets({ ...DEFAULT_PROCESS_OPTS, aliases: 'aliases.json' })).rejects.toThrow(
            'Invalid alias entry for "missing_file": expected non-empty string "file".'
        );
    });

    it('emits isLooping: true in chunked stream manifest when explicitly marked in aliases', async () => {
        (pcmModule.calculatePCMSize as ReturnType<typeof vi.fn>).mockReturnValue(20.0);
        mockFs.readdirSync.mockReturnValue(['bgm.wav']);
        mockFs.readFileSync.mockReturnValue(
            JSON.stringify({
                bgm_main: { file: 'bgm', priority: 'high', isLooping: true }
            })
        );

        await processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0, aliases: 'aliases.json' });

        const streamManifestCall = mockFs.writeFileSync.mock.calls.find((c: any[]) =>
            String(c[0]).endsWith('bgm.json')
        );
        expect(streamManifestCall).toBeDefined();
        const streamManifest = JSON.parse(streamManifestCall![1] as string);
        expect(streamManifest).toEqual({
            isLooping: true,
            chunks: [{ url: '/assets/bgm_000.ogg' }]
        });

        const soundManifestCall = mockFs.writeFileSync.mock.calls.find((c: any[]) =>
            String(c[0]).includes('sound-manifest')
        );
        const soundManifest = JSON.parse(soundManifestCall![1] as string);
        expect(soundManifest.bgm_main).toEqual({
            url: '/assets/bgm.json',
            priority: 'high',
            isStream: true
        });
    });

    it('emits isLooping: false in chunked stream manifest for explicit false or omitted metadata', async () => {
        (pcmModule.calculatePCMSize as ReturnType<typeof vi.fn>).mockReturnValue(20.0);

        // 1. Explicit isLooping: false
        mockFs.readdirSync.mockReturnValue(['cutscene.wav']);
        mockFs.readFileSync.mockReturnValue(
            JSON.stringify({
                cutscene_intro: { file: 'cutscene', isLooping: false }
            })
        );
        await processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0, aliases: 'aliases.json' });

        let streamCall = mockFs.writeFileSync.mock.calls.find((c: any[]) => String(c[0]).endsWith('cutscene.json'));
        expect(JSON.parse(streamCall![1] as string).isLooping).toBe(false);

        // 2. No aliases file (omitted metadata)
        vi.clearAllMocks();
        mockValidate.mockReturnValue([true, { errors: [], warnings: [] }]);
        mockFs.existsSync.mockReturnValue(true);
        mockFs.readdirSync.mockReturnValue(['narration.wav']);
        await processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0 });

        streamCall = mockFs.writeFileSync.mock.calls.find((c: any[]) => String(c[0]).endsWith('narration.json'));
        expect(JSON.parse(streamCall![1] as string).isLooping).toBe(false);

        // 3. Shorthand string alias and structured alias without isLooping
        vi.clearAllMocks();
        mockValidate.mockReturnValue([true, { errors: [], warnings: [] }]);
        mockFs.existsSync.mockReturnValue(true);
        mockFs.readdirSync.mockReturnValue(['shorthand.wav', 'structured.wav']);
        mockFs.readFileSync.mockReturnValue(
            JSON.stringify({
                short_id: 'shorthand',
                struct_id: { file: 'structured', priority: 'low' }
            })
        );
        await processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0, aliases: 'aliases.json' });

        const shortCall = mockFs.writeFileSync.mock.calls.find((c: any[]) => String(c[0]).endsWith('shorthand.json'));
        const structCall = mockFs.writeFileSync.mock.calls.find((c: any[]) => String(c[0]).endsWith('structured.json'));
        expect(JSON.parse(shortCall![1] as string).isLooping).toBe(false);
        expect(JSON.parse(structCall![1] as string).isLooping).toBe(false);
    });

    it('allows multiple aliases for the same chunked file when isLooping matches and rejects conflicts', async () => {
        (pcmModule.calculatePCMSize as ReturnType<typeof vi.fn>).mockReturnValue(20.0);
        mockFs.readdirSync.mockReturnValue(['bgm.wav']);

        mockFs.readFileSync.mockReturnValueOnce(
            JSON.stringify({
                bgm_a: { file: 'bgm', isLooping: true },
                bgm_b: { file: 'bgm', isLooping: true }
            })
        );
        await processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0, aliases: 'aliases.json' });
        const streamCall = mockFs.writeFileSync.mock.calls.find((c: any[]) => String(c[0]).endsWith('bgm.json'));
        expect(JSON.parse(streamCall![1] as string).isLooping).toBe(true);

        mockFs.readFileSync.mockReturnValueOnce(
            JSON.stringify({
                bgm_loop: { file: 'bgm', isLooping: true },
                bgm_oneshot: { file: 'bgm', isLooping: false }
            })
        );
        await expect(
            processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0, aliases: 'aliases.json' })
        ).rejects.toThrow(
            'Conflicting stream isLooping metadata for physical asset "bgm": logical IDs [bgm_loop, bgm_oneshot] resolve to different isLooping values.'
        );

        mockFs.readFileSync.mockReturnValueOnce(
            JSON.stringify({
                bgm_loop: { file: 'bgm', isLooping: true },
                bgm_default: 'bgm'
            })
        );
        await expect(
            processAssets({ ...DEFAULT_PROCESS_OPTS, quotaMb: 10.0, aliases: 'aliases.json' })
        ).rejects.toThrow(
            'Conflicting stream isLooping metadata for physical asset "bgm": logical IDs [bgm_loop, bgm_default] resolve to different isLooping values.'
        );
    });
});

describe('parseAliasEntry', () => {
    it('parses shorthand strings and structured alias objects', () => {
        expect(parseAliasEntry('kick', 'kick_raw')).toEqual({
            file: 'kick_raw',
            alias: { logicalId: 'kick' }
        });
        expect(parseAliasEntry('explosion', { file: 'boom_raw' })).toEqual({
            file: 'boom_raw',
            alias: { logicalId: 'explosion' }
        });
        expect(parseAliasEntry('explosion_high', { file: 'boom_raw', priority: 'high' })).toEqual({
            file: 'boom_raw',
            alias: { logicalId: 'explosion_high', priority: 'high' }
        });
        expect(parseAliasEntry('bgm_loop', { file: 'bgm_raw', priority: 'high', isLooping: true })).toEqual({
            file: 'bgm_raw',
            alias: { logicalId: 'bgm_loop', priority: 'high', isLooping: true }
        });
        expect(parseAliasEntry('bgm_oneshot', { file: 'bgm_raw', isLooping: false })).toEqual({
            file: 'bgm_raw',
            alias: { logicalId: 'bgm_oneshot', isLooping: false }
        });
    });

    it('rejects empty string, missing/blank file, invalid priority/isLooping, null, and array entries', () => {
        expect(() => parseAliasEntry('empty_str', '')).toThrow(
            'Invalid alias entry for "empty_str": physical filename must be a non-empty string.'
        );
        expect(() => parseAliasEntry('blank_str', ' \t ')).toThrow(
            'Invalid alias entry for "blank_str": physical filename must be a non-empty string.'
        );
        expect(() => parseAliasEntry('non_str_file', { file: 42 })).toThrow(
            'Invalid alias entry for "non_str_file": expected non-empty string "file".'
        );
        expect(() => parseAliasEntry('blank_file', { file: '   ' })).toThrow(
            'Invalid alias entry for "blank_file": expected non-empty string "file".'
        );
        expect(() => parseAliasEntry('bad_prio', { file: 'dummy', priority: 'urgent' })).toThrow(
            'Invalid alias priority for "bad_prio": expected "high" or "low".'
        );
        expect(() => parseAliasEntry('bad_loop_str', { file: 'dummy', isLooping: 'true' })).toThrow(
            'Invalid alias isLooping for "bad_loop_str": expected boolean.'
        );
        expect(() => parseAliasEntry('bad_loop_num', { file: 'dummy', isLooping: 1 })).toThrow(
            'Invalid alias isLooping for "bad_loop_num": expected boolean.'
        );
        expect(() => parseAliasEntry('bad_loop_null', { file: 'dummy', isLooping: null })).toThrow(
            'Invalid alias isLooping for "bad_loop_null": expected boolean.'
        );
        expect(() => parseAliasEntry('null_entry', null)).toThrow(
            'Invalid alias entry for "null_entry": expected string or { file, priority?, isLooping? }.'
        );
        expect(() => parseAliasEntry('array_entry', ['dummy'])).toThrow(
            'Invalid alias entry for "array_entry": expected string or { file, priority?, isLooping? }.'
        );
    });
});

describe('prepareAliases', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockFs.existsSync.mockReturnValue(true);
        mockFs.readdirSync.mockReturnValue(['sound1.wav', 'sound2.mp3', 'notes.txt']);
        mockFs.writeFileSync.mockReset();
        vi.spyOn(console, 'log').mockImplementation(() => {});
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('writes alias template with placeholders only for audio files (not .txt)', async () => {
        mockFs.readdirSync.mockReturnValue([
            'sound1.wav',
            'sound2.mp3',
            'sound3.ogg',
            'sound4.flac',
            'sound5.aiff',
            'sound6.m4a',
            'notes.txt'
        ]);
        await prepareAliases('input', 'aliases.json');

        expect(mockFs.writeFileSync).toHaveBeenCalledTimes(1);
        const writtenStr = mockFs.writeFileSync.mock.calls[0][1] as string;
        expect(writtenStr).toMatch(/\n$/);

        const written = JSON.parse(writtenStr);
        expect(Object.keys(written)).toHaveLength(6);
        expect(written['placeholder1']).toBe('sound1');
        expect(written['placeholder2']).toBe('sound2');
        expect(written['placeholder3']).toBe('sound3');
        expect(written['placeholder4']).toBe('sound4');
        expect(written['placeholder5']).toBe('sound5');
        expect(written['placeholder6']).toBe('sound6');
    });

    it('creates output directory when it does not exist', async () => {
        mockFs.existsSync.mockImplementation((p: string) => !p.includes('out'));

        await prepareAliases('input', 'out/aliases.json');

        expect(mockFs.mkdirSync).toHaveBeenCalledWith('out', { recursive: true });
    });

    it('returns early and logs error when inputDir does not exist', async () => {
        mockFs.existsSync.mockReturnValue(false);

        await prepareAliases('missing-input', 'aliases.json');

        expect(console.error).toHaveBeenCalledWith(expect.stringContaining('Input directory not found'));
        expect(mockFs.writeFileSync).not.toHaveBeenCalled();
    });

    it('logs the output path and placeholder count after writing', async () => {
        await prepareAliases('input', 'aliases.json');

        expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Prepared aliases template'));
        expect(console.log).toHaveBeenCalledWith(expect.stringContaining('2 placeholders'));
    });

    it('writes an empty object when input directory contains no audio files', async () => {
        mockFs.readdirSync.mockReturnValue(['readme.txt', 'image.png']);

        await prepareAliases('input', 'aliases.json');

        const written = JSON.parse(mockFs.writeFileSync.mock.calls[0][1] as string);
        expect(Object.keys(written)).toHaveLength(0);
    });
});
