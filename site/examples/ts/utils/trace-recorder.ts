import { Descendant, Editor, NodeEntry, Operation, Transforms } from 'slate'

/**
 * Deep clone a value using JSON serialization.
 * Suitable for Slate document structures which are JSON-serializable.
 */
export const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

/**
 * Represents a recorded trace of Slate editing operations.
 */
export interface SlateTrace {
  /** The initial document state when recording started */
  start: Descendant[]
  /** All low-level atomic operations that were applied */
  operations: Operation[]
  /**
   * High-level Slate.js operations are often composed of multiple low-level
   * atomic operations. All the atomic operations are stored in the `operations`
   * array, this array records the indices in `operations` where each high-level
   * operation (most likely) begins. It records the index of the next operation
   * when Slate `.normalize()` is called, which usually happens after each
   * high-level operation.
   */
  checkpoints: number[]
}

/**
 * A utility class that instruments a Slate editor to record all operations
 * for later replay. Attach this to an existing editor instance.
 */
export class SlateTraceRecorder {
  public readonly editor: Editor
  public readonly start: Descendant[]
  public readonly operations: Operation[] = []
  public readonly checkpoints: number[] = []
  private isRecording: boolean = true

  constructor(editor: Editor) {
    this.editor = editor
    // Capture initial state
    this.start = clone(editor.children)

    const { apply, normalizeNode } = this.editor

    // 1. Capture every operation into our permanent log
    this.editor.apply = (op: Operation) => {
      if (this.isRecording) {
        this.operations.push(clone(op))
      }
      apply(op)
    }

    // 2. Mark high-level boundaries
    this.editor.normalizeNode = (entry: NodeEntry) => {
      const [, path] = entry
      if (path.length === 0 && this.isRecording) {
        // Record where the NEXT batch of operations will begin
        this.checkpoints.push(this.operations.length)
      }
      normalizeNode(entry)
    }
  }

  /**
   * Get the current document state.
   */
  public getCurrentState(): Descendant[] {
    return clone(this.editor.children)
  }

  /**
   * Get current state as JSON string.
   */
  public getCurrentStateJSON(): string {
    return JSON.stringify(this.getCurrentState(), null, 2)
  }

  /**
   * Get the current trace data.
   */
  public getTrace(): SlateTrace {
    return {
      start: clone(this.start),
      operations: clone(this.operations),
      checkpoints: [...this.checkpoints],
    }
  }

  /**
   * Get trace as a JSON string (for easy copy-paste from console).
   */
  public getTraceJSON(): string {
    return JSON.stringify(this.getTrace(), null, 2)
  }

  /**
   * Download the trace as a JSON file.
   */
  public downloadTrace(filename: string = 'slate-trace.json'): void {
    const json = this.getTraceJSON()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  /**
   * Pause recording.
   */
  public pause(): void {
    this.isRecording = false
  }

  /**
   * Resume recording.
   */
  public resume(): void {
    this.isRecording = true
  }

  /**
   * Check if currently recording.
   */
  public get recording(): boolean {
    return this.isRecording
  }

  /**
   * Get a summary of the current trace.
   */
  public getSummary(): {
    operationCount: number
    checkpointCount: number
    isRecording: boolean
  } {
    return {
      operationCount: this.operations.length,
      checkpointCount: this.checkpoints.length,
      isRecording: this.isRecording,
    }
  }

  /**
   * Clear recorded operations (but keep the start state).
   */
  public clear(): void {
    this.operations.length = 0
    this.checkpoints.length = 0
  }

  /**
   * Reset with current editor state as new start.
   */
  public reset(): void {
    ;(this as any).start = clone(this.editor.children)
    this.operations.length = 0
    this.checkpoints.length = 0
    // Clear selection to prevent invalid path references
    this.editor.selection = null
    this.editor.marks = null
  }

  /**
   * Clear to an empty document and reset trace.
   */
  public clearToEmpty(): void {
    const emptyDoc: Descendant[] = [{ type: 'paragraph', children: [{ text: '' }] } as any]
    ;(this as any).start = clone(emptyDoc)
    this.operations.length = 0
    this.checkpoints.length = 0
  }
}

/**
 * Global trace recorder instance, accessible from browser console.
 */
declare global {
  interface Window {
    slateTraceRecorder?: SlateTraceRecorder
    getSlateTrace?: () => SlateTrace
    downloadSlateTrace?: (filename?: string) => void
    slateTraceSummary?: () => void
  }
}

/**
 * Instrument an editor with trace recording and expose it globally.
 * Call this after creating your editor.
 */
export function setupGlobalTraceRecorder(editor: Editor): SlateTraceRecorder {
  const recorder = new SlateTraceRecorder(editor)

  // Expose to window for console access
  window.slateTraceRecorder = recorder

  // Convenience functions
  window.getSlateTrace = () => recorder.getTrace()
  window.downloadSlateTrace = (filename?: string) => recorder.downloadTrace(filename)
  window.slateTraceSummary = () => {
    const summary = recorder.getSummary()
    console.log('=== Slate Trace Summary ===')
    console.log(`Operations recorded: ${summary.operationCount}`)
    console.log(`Checkpoints: ${summary.checkpointCount}`)
    console.log(`Currently recording: ${summary.isRecording}`)
    console.log('')
    console.log('Available commands:')
    console.log('  getSlateTrace()          - Get the trace object')
    console.log('  downloadSlateTrace()     - Download trace as JSON file')
    console.log('  slateTraceRecorder       - Access the recorder instance')
    console.log('    .pause()               - Pause recording')
    console.log('    .resume()              - Resume recording')
    console.log('    .reset()               - Reset with current state as start')
    console.log('    .clear()               - Clear operations but keep start')
    console.log('    .getTraceJSON()        - Get trace as JSON string')
  }

  // Log initial message
  console.log(
    '%c🎬 Slate Trace Recorder Active',
    'color: #4CAF50; font-weight: bold; font-size: 14px;'
  )
  console.log('Type slateTraceSummary() for available commands.')

  return recorder
}
