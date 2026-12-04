import { describe, it, expect, beforeEach, afterEach, vi, type MockInstance } from 'vitest';
import { Logger, LogLevel, LogTimestampFormat } from '../src/Logger.js';

/**
 * Test suite for Logger class
 * 
 * The Logger is responsible for:
 * - Providing centralized logging functionality across the application
 * - Supporting different log levels (DEBUG, INFO, WARN, ERROR, TRACE, NONE)
 * - Configurable timestamp formats for log entries (ISO, LOCAL, OFF)
 * - Production mode gating (host-controlled; disables most logging in production)
 * - Console method integration (time, group, dir, table, etc.)
 * 
 * These tests verify the logger's behavior by mocking console methods and
 * asserting on what gets called, ensuring log level filtering, timestamp
 * formatting, and production mode work correctly.
 */
describe('Logger', () => {
    // Spies for console methods
    let consoleInfoSpy: MockInstance;
    let consoleDebugSpy: MockInstance;
    let consoleErrorSpy: MockInstance;
    let consoleWarnSpy: MockInstance;
    let consoleTraceSpy: MockInstance;
    let consoleClearSpy: MockInstance;
    let consoleTimeSpy: MockInstance;
    let consoleTimeEndSpy: MockInstance;
    let consoleGroupSpy: MockInstance;
    let consoleGroupEndSpy: MockInstance;
    let consoleGroupCollapsedSpy: MockInstance;
    let consoleDirSpy: MockInstance;
    let consoleDirxmlSpy: MockInstance;
    let consoleTableSpy: MockInstance;

    beforeEach(() => {
        // Reset log level to default before each test
        Logger.setLogLevel(LogLevel.ERROR);
        Logger.setTimestampFormat(LogTimestampFormat.ISO);
        // Production gating is host-declared state that persists across tests,
        // so reset it here rather than relying on each suite to restore it.
        Logger.setProduction(false);

        // Mock all console methods
        consoleInfoSpy = vi.spyOn(console, 'info').mockImplementation(() => { });
        consoleDebugSpy = vi.spyOn(console, 'debug').mockImplementation(() => { });
        consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
        consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => { });
        consoleTraceSpy = vi.spyOn(console, 'trace').mockImplementation(() => { });
        consoleClearSpy = vi.spyOn(console, 'clear').mockImplementation(() => { });
        consoleTimeSpy = vi.spyOn(console, 'time').mockImplementation(() => { });
        consoleTimeEndSpy = vi.spyOn(console, 'timeEnd').mockImplementation(() => { });
        consoleGroupSpy = vi.spyOn(console, 'group').mockImplementation(() => { });
        consoleGroupEndSpy = vi.spyOn(console, 'groupEnd').mockImplementation(() => { });
        consoleGroupCollapsedSpy = vi.spyOn(console, 'groupCollapsed').mockImplementation(() => { });
        consoleDirSpy = vi.spyOn(console, 'dir').mockImplementation(() => { });
        consoleDirxmlSpy = vi.spyOn(console, 'dirxml').mockImplementation(() => { });
        consoleTableSpy = vi.spyOn(console, 'table').mockImplementation(() => { });
    });

    afterEach(() => {
        // Restore all mocks
        vi.restoreAllMocks();
    });

    describe('Log Level Configuration', () => {
        it('should set log level and allow DEBUG messages when set to DEBUG', () => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('test debug');
            expect(consoleDebugSpy).toHaveBeenCalledWith(
                expect.stringContaining('test debug')
            );
        });

        it('should filter messages below the current log level', () => {
            Logger.setLogLevel(LogLevel.WARN);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug message');
            Logger.info('info message');
            Logger.warn('warn message');
            Logger.error('error message');

            // DEBUG and INFO should be filtered out at WARN level
            expect(consoleDebugSpy).not.toHaveBeenCalledWith(expect.stringContaining('debug message'));
            expect(consoleInfoSpy).not.toHaveBeenCalledWith(expect.stringContaining('info message'));
            expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('warn message'));
            expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('error message'));
        });

        it('should log nothing when level is NONE', () => {
            Logger.setLogLevel(LogLevel.NONE);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug');
            Logger.info('info');
            Logger.warn('warn');
            Logger.error('error');
            Logger.trace('trace');

            expect(consoleDebugSpy).not.toHaveBeenCalled();
            expect(consoleInfoSpy).not.toHaveBeenCalled();
            expect(consoleWarnSpy).not.toHaveBeenCalled();
            expect(consoleErrorSpy).not.toHaveBeenCalled();
            expect(consoleTraceSpy).not.toHaveBeenCalled();
        });

        it('should log DEBUG, INFO, WARN, ERROR when level is DEBUG', () => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug');
            Logger.info('info');
            Logger.warn('warn');
            Logger.error('error');

            // DEBUG uses console.debug and INFO uses console.info
            expect(consoleDebugSpy).toHaveBeenCalledWith(expect.stringContaining('debug'));
            expect(consoleInfoSpy).toHaveBeenCalledWith(expect.stringContaining('info'));
            expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('warn'));
            expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('error'));
        });

        it('should log WARN, ERROR when level is WARN', () => {
            Logger.setLogLevel(LogLevel.WARN);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug');
            Logger.info('info');
            Logger.warn('warn');
            Logger.error('error');

            expect(consoleDebugSpy).not.toHaveBeenCalled();
            expect(consoleInfoSpy).not.toHaveBeenCalled();
            expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('warn'));
            expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('error'));
        });

        it('should log ERROR when level is ERROR', () => {
            Logger.setLogLevel(LogLevel.ERROR);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug');
            Logger.info('info');
            Logger.warn('warn');
            Logger.error('error');

            expect(consoleDebugSpy).not.toHaveBeenCalled();
            expect(consoleInfoSpy).not.toHaveBeenCalled();
            expect(consoleWarnSpy).not.toHaveBeenCalled();
            expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('error'));
        });

        it('should ignore an invalid log level and keep the last valid one', () => {
            Logger.setLogLevel(LogLevel.ERROR);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            // Values a JavaScript caller could pass despite the signature.
            Logger.setLogLevel(999 as unknown as LogLevel);
            Logger.setLogLevel(null as unknown as LogLevel);
            Logger.setLogLevel(undefined as unknown as LogLevel);
            Logger.setLogLevel('INVALID' as unknown as LogLevel);

            Logger.warn('still filtered');
            Logger.error('still logged');

            // ERROR is still in force: WARN suppressed, ERROR emitted. A
            // fall-through would have emitted both.
            expect(consoleWarnSpy).not.toHaveBeenCalled();
            expect(consoleErrorSpy).toHaveBeenCalledWith('[] still logged');
        });
    });

    describe('Timestamp Format Configuration', () => {
        /**
         * The sparse enum was the defect: OFF = 0, LOCAL = 1, ISO = 3 left an
         * unexplained hole at 2, so the values could not be treated as a dense
         * ordered range. They are now 0, 1, 2 in declaration order.
         */
        it('should number the timestamp formats sequentially from zero', () => {
            expect(LogTimestampFormat.OFF).toBe(0);
            expect(LogTimestampFormat.LOCAL).toBe(1);
            expect(LogTimestampFormat.ISO).toBe(2);
        });

        it('should use ISO format by default', () => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.ISO);

            Logger.info('test message');

            // ISO format includes 'T' and 'Z' or timezone offset
            expect(consoleInfoSpy).toHaveBeenCalledWith(
                expect.stringMatching(/^\[.*T.*\] test message$/)
            );
        });

        it('should use LOCAL format when configured', () => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.LOCAL);

            Logger.info('test message');

            // Local format is non-empty, so it is distinguishable from OFF.
            expect(consoleInfoSpy).toHaveBeenCalledWith(
                expect.stringMatching(/^\[.+\] test message$/)
            );
        });

        it('should show empty brackets when format is OFF', () => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.info('test message');

            // OFF still wraps empty string in brackets
            expect(consoleInfoSpy).toHaveBeenCalledWith(
                '[] test message'
            );
        });

        it('should ignore an invalid timestamp format and keep the last valid one', () => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            // Every value below is a member-check failure.
            Logger.setTimestampFormat(999 as unknown as LogTimestampFormat);
            Logger.setTimestampFormat('INVALID' as unknown as LogTimestampFormat);

            Logger.info('not reformatted');

            // Still OFF: an empty `[]` prefix, not an ISO or local timestamp.
            expect(consoleInfoSpy).toHaveBeenCalledWith('[] not reformatted');
        });
    });

    describe('Logging Methods', () => {
        beforeEach(() => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);
        });

        describe('info', () => {
            it('should log info message with optional params using console.log', () => {
                Logger.info('info message', { key: 'value' }, 123);

                expect(consoleInfoSpy).toHaveBeenCalledWith(
                    '[] info message',
                    { key: 'value' },
                    123
                );
            });

            it('should handle null and undefined messages', () => {
                Logger.info(null as any);
                Logger.info(undefined as any);

                expect(consoleInfoSpy).toHaveBeenCalledTimes(2);
                expect(consoleInfoSpy).toHaveBeenCalledWith('[] null');
                expect(consoleInfoSpy).toHaveBeenCalledWith('[] undefined');
            });
        });

        describe('debug', () => {
            it('should log debug message with optional params using console.log', () => {
                Logger.debug('debug message', { data: 'test' });

                expect(consoleDebugSpy).toHaveBeenCalledWith(
                    '[] debug message',
                    { data: 'test' }
                );
            });

            it('should handle null and undefined data', () => {
                Logger.debug('message', null as any);
                Logger.debug('message', undefined as any);

                expect(consoleDebugSpy).toHaveBeenCalledTimes(2);
            });
        });

        describe('warn', () => {
            it('should log warn message with optional params using console.warn', () => {
                Logger.warn('warning message');

                expect(consoleWarnSpy).toHaveBeenCalledWith(
                    '[] warning message'
                );
            });

            it('should handle null and undefined messages', () => {
                Logger.warn(null as any);
                Logger.warn(undefined as any);

                expect(consoleWarnSpy).toHaveBeenCalledTimes(2);
            });
        });

        describe('error', () => {
            it('should log error message with optional params using console.error', () => {
                Logger.error('error message', new Error('test error'));

                expect(consoleErrorSpy).toHaveBeenCalledWith(
                    '[] error message',
                    expect.any(Error)
                );
            });

            it('should handle null and undefined error objects', () => {
                Logger.error('error message', null as any);
                Logger.error('error message', undefined as any);

                expect(consoleErrorSpy).toHaveBeenCalledTimes(2);
            });

            it('should log errors at ERROR level', () => {
                Logger.setLogLevel(LogLevel.ERROR);
                Logger.error('error message');

                expect(consoleErrorSpy).toHaveBeenCalledWith(
                    '[] error message'
                );
            });
        });

        describe('trace', () => {
            it('should log trace message with stack trace using console.trace', () => {
                Logger.setLogLevel(LogLevel.TRACE);
                Logger.trace('trace message');

                expect(consoleTraceSpy).toHaveBeenCalledWith(
                    '[] trace message'
                );
            });

            it('should not log trace at ERROR level', () => {
                Logger.setLogLevel(LogLevel.ERROR);
                Logger.trace('trace message');

                expect(consoleTraceSpy).not.toHaveBeenCalled();
            });
        });
    });

    describe('Production Mode', () => {
        // `production` is host-declared via setProduction(), not detected at
        // import time, so it is set and reset explicitly here. The outer
        // beforeEach also resets it, guarding against leakage into other suites.
        afterEach(() => {
            Logger.setProduction(false);
        });

        it('should suppress the development-only methods but keep warn, error and clear', () => {
            Logger.setLogLevel(LogLevel.TRACE);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);
            Logger.setProduction(true);

            Logger.debug('debug');
            Logger.info('info');
            Logger.trace('trace');
            Logger.time('timer');
            Logger.timeEnd('timer');
            Logger.group('group');
            Logger.groupEnd();
            Logger.groupCollapsed('collapsed');
            Logger.dir({});
            Logger.dirxml({});
            Logger.table([]);

            // Every development-only path is silenced.
            expect(consoleDebugSpy).not.toHaveBeenCalled();
            expect(consoleInfoSpy).not.toHaveBeenCalled();
            expect(consoleTraceSpy).not.toHaveBeenCalled();
            expect(consoleTimeSpy).not.toHaveBeenCalled();
            expect(consoleTimeEndSpy).not.toHaveBeenCalled();
            expect(consoleGroupSpy).not.toHaveBeenCalled();
            expect(consoleGroupEndSpy).not.toHaveBeenCalled();
            expect(consoleGroupCollapsedSpy).not.toHaveBeenCalled();
            expect(consoleDirSpy).not.toHaveBeenCalled();
            expect(consoleDirxmlSpy).not.toHaveBeenCalled();
            expect(consoleTableSpy).not.toHaveBeenCalled();

            // The deliberate exceptions still work in production.
            Logger.warn('warning');
            Logger.error('error');
            Logger.clear();

            expect(consoleWarnSpy).toHaveBeenCalledWith('[] warning');
            expect(consoleErrorSpy).toHaveBeenCalledWith('[] error');
            expect(consoleClearSpy).toHaveBeenCalled();
        });

        it('should restore development output when production is turned back off', () => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.setProduction(true);
            Logger.debug('suppressed');
            expect(consoleDebugSpy).not.toHaveBeenCalled();

            Logger.setProduction(false);
            Logger.debug('emitted');
            expect(consoleDebugSpy).toHaveBeenCalledWith('[] emitted');
        });
    });

    describe('Console Utilities', () => {
        beforeEach(() => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);
        });

        describe('clear', () => {
            it('should call console.clear when log level is not NONE', () => {
                Logger.clear();
                expect(consoleClearSpy).toHaveBeenCalled();
            });

            it('should not call console.clear when log level is NONE', () => {
                Logger.setLogLevel(LogLevel.NONE);
                Logger.clear();
                expect(consoleClearSpy).not.toHaveBeenCalled();
            });
        });

        describe('time and timeEnd', () => {
            it('should call console.time with label', () => {
                Logger.time('test-timer');
                expect(consoleTimeSpy).toHaveBeenCalledWith('test-timer');
            });

            it('should call console.timeEnd with label', () => {
                Logger.timeEnd('test-timer');
                expect(consoleTimeEndSpy).toHaveBeenCalledWith('test-timer');
            });

            it('should not call time/timeEnd when log level is NONE', () => {
                Logger.setLogLevel(LogLevel.NONE);
                Logger.time('timer');
                Logger.timeEnd('timer');
                expect(consoleTimeSpy).not.toHaveBeenCalled();
                expect(consoleTimeEndSpy).not.toHaveBeenCalled();
            });
        });

        describe('group and groupEnd', () => {
            it('should call console.group with label', () => {
                Logger.group('test group');
                expect(consoleGroupSpy).toHaveBeenCalledWith('test group');
            });

            it('should call console.groupEnd', () => {
                Logger.groupEnd();
                expect(consoleGroupEndSpy).toHaveBeenCalled();
            });

            it('should not call group/groupEnd when log level is NONE', () => {
                Logger.setLogLevel(LogLevel.NONE);
                Logger.group('group');
                Logger.groupEnd();
                expect(consoleGroupSpy).not.toHaveBeenCalled();
                expect(consoleGroupEndSpy).not.toHaveBeenCalled();
            });
        });

        describe('groupCollapsed', () => {
            it('should call console.groupCollapsed with label', () => {
                Logger.groupCollapsed('collapsed group');
                expect(consoleGroupCollapsedSpy).toHaveBeenCalledWith('collapsed group');
            });

            it('should not call groupCollapsed when log level is NONE', () => {
                Logger.setLogLevel(LogLevel.NONE);
                Logger.groupCollapsed('group');
                expect(consoleGroupCollapsedSpy).not.toHaveBeenCalled();
            });
        });

        describe('dir', () => {
            it('should call console.dir with object', () => {
                const obj = { nested: { value: 123 } };
                Logger.dir(obj);
                expect(consoleDirSpy).toHaveBeenCalledWith(obj);
            });

            it('should not call dir when log level is NONE', () => {
                Logger.setLogLevel(LogLevel.NONE);
                Logger.dir({});
                expect(consoleDirSpy).not.toHaveBeenCalled();
            });
        });

        describe('dirxml', () => {
            it('should call console.dirxml with value', () => {
                const xml = { tagName: 'div', children: [] }; // Mock XML-like object
                Logger.dirxml(xml);
                expect(consoleDirxmlSpy).toHaveBeenCalledWith(xml);
            });

            it('should not call dirxml when log level is NONE', () => {
                Logger.setLogLevel(LogLevel.NONE);
                Logger.dirxml({});
                expect(consoleDirxmlSpy).not.toHaveBeenCalled();
            });
        });

        describe('table', () => {
            it('should call console.table with tabular data', () => {
                const data = [{ name: 'John', age: 30 }, { name: 'Jane', age: 25 }];
                Logger.table(data);
                expect(consoleTableSpy).toHaveBeenCalledWith(data, undefined);
            });

            it('should call console.table with properties array', () => {
                const data = [{ name: 'John', age: 30 }, { name: 'Jane', age: 25 }];
                Logger.table(data, ['name']);
                expect(consoleTableSpy).toHaveBeenCalledWith(data, ['name']);
            });

            it('should not call table when log level is NONE', () => {
                Logger.setLogLevel(LogLevel.NONE);
                Logger.table([]);
                expect(consoleTableSpy).not.toHaveBeenCalled();
            });
        });
    });

    describe('Complex Data Types', () => {
        beforeEach(() => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);
        });

        it('should handle circular references', () => {
            const circular: any = { name: 'test' };
            circular.self = circular;

            expect(() => Logger.info('circular', circular)).not.toThrow();
            expect(consoleInfoSpy).toHaveBeenCalled();
        });

        it('should handle large objects', () => {
            const largeObj: Record<string, string> = {};
            for (let i = 0; i < 1000; i++) {
                largeObj[`key${i}`] = `value${i}`;
            }

            expect(() => Logger.info('large object', largeObj)).not.toThrow();
            expect(consoleInfoSpy).toHaveBeenCalled();
        });

        it('should handle arrays', () => {
            expect(() => Logger.info('array', [1, 2, 3, { nested: 'value' }])).not.toThrow();
            expect(consoleInfoSpy).toHaveBeenCalled();
        });

        it('should handle functions', () => {
            const fn = function testFn() { return 'test'; };
            expect(() => Logger.info('function', fn)).not.toThrow();
            expect(consoleInfoSpy).toHaveBeenCalled();
        });

        it('should handle dates', () => {
            const date = new Date();
            expect(() => Logger.info('date', date)).not.toThrow();
            expect(consoleInfoSpy).toHaveBeenCalled();
        });

        it('should handle regex', () => {
            expect(() => Logger.info('regex', /test/g)).not.toThrow();
            expect(consoleInfoSpy).toHaveBeenCalled();
        });

        it('should handle empty values', () => {
            Logger.info('');
            Logger.info('empty object', {});
            Logger.info('empty array', []);
            Logger.error('empty error', new Error('Test error message'));

            expect(consoleInfoSpy).toHaveBeenCalledTimes(3);
            expect(consoleErrorSpy).toHaveBeenCalled();
        });
    });

    describe('static-only API', () => {
        /**
         * The dead singleton must be gone. Logger has always been used through
         * its static methods, so a live getInstance()/_instance pair was pure
         * surface area: an instance pathway nobody calls, that would still let
         * a caller hold a second Logger object with no purpose.
         */
        it('should expose no getInstance method and no instance field', () => {
            expect('getInstance' in Logger).toBe(false);
            expect('_instance' in Logger).toBe(false);
        });

        /**
         * Removing the instance API must not disturb the logging API: every
         * level and both configuration setters are still callable statically.
         */
        it('should keep logging available through static methods', () => {
            expect(typeof Logger.info).toBe('function');
            expect(typeof Logger.debug).toBe('function');
            expect(typeof Logger.warn).toBe('function');
            expect(typeof Logger.error).toBe('function');
            expect(typeof Logger.trace).toBe('function');
            expect(typeof Logger.setLogLevel).toBe('function');
            expect(typeof Logger.setTimestampFormat).toBe('function');
        });
    });

    describe('Log Level Hierarchy', () => {
        it('should log every level when set to TRACE', () => {
            Logger.setLogLevel(LogLevel.TRACE);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug');
            Logger.info('info');
            Logger.warn('warn');
            Logger.error('error');
            Logger.trace('trace');

            expect(consoleDebugSpy).toHaveBeenCalledWith('[] debug');
            expect(consoleInfoSpy).toHaveBeenCalledWith('[] info');
            expect(consoleWarnSpy).toHaveBeenCalledWith('[] warn');
            expect(consoleErrorSpy).toHaveBeenCalledWith('[] error');
            expect(consoleTraceSpy).toHaveBeenCalledWith('[] trace');
        });

        it('should log DEBUG, INFO, WARN, ERROR at DEBUG level', () => {
            Logger.setLogLevel(LogLevel.DEBUG);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug');
            Logger.info('info');
            Logger.warn('warn');
            Logger.error('error');

            // DEBUG uses console.debug and INFO uses console.info (2 calls)
            // WARN uses console.warn (1 call)
            // ERROR uses console.error (1 call)
            expect(consoleDebugSpy).toHaveBeenCalledTimes(1);
            expect(consoleInfoSpy).toHaveBeenCalledTimes(1);
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
            expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
        });

        it('should log INFO, WARN, ERROR at INFO level', () => {
            Logger.setLogLevel(LogLevel.INFO);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug');
            Logger.info('info');
            Logger.warn('warn');
            Logger.error('error');

            expect(consoleDebugSpy).not.toHaveBeenCalled();
            expect(consoleInfoSpy).toHaveBeenCalledTimes(1); // info only
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
            expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
        });

        it('should log WARN, ERROR at WARN level', () => {
            Logger.setLogLevel(LogLevel.WARN);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug');
            Logger.info('info');
            Logger.warn('warn');
            Logger.error('error');

            expect(consoleDebugSpy).not.toHaveBeenCalled();
            expect(consoleInfoSpy).not.toHaveBeenCalled();
            expect(consoleWarnSpy).toHaveBeenCalledTimes(1);
            expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
        });

        it('should log ERROR at ERROR level', () => {
            Logger.setLogLevel(LogLevel.ERROR);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug');
            Logger.info('info');
            Logger.warn('warn');
            Logger.error('error');

            expect(consoleDebugSpy).not.toHaveBeenCalled();
            expect(consoleInfoSpy).not.toHaveBeenCalled();
            expect(consoleWarnSpy).not.toHaveBeenCalled();
            expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
        });

        it('should log nothing at NONE level', () => {
            Logger.setLogLevel(LogLevel.NONE);
            Logger.setTimestampFormat(LogTimestampFormat.OFF);

            Logger.debug('debug');
            Logger.info('info');
            Logger.warn('warn');
            Logger.error('error');

            expect(consoleDebugSpy).not.toHaveBeenCalled();
            expect(consoleInfoSpy).not.toHaveBeenCalled();
            expect(consoleWarnSpy).not.toHaveBeenCalled();
            expect(consoleErrorSpy).not.toHaveBeenCalled();
        });
    });
});