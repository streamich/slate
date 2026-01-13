import React, { useState, useEffect, useCallback } from 'react'
import { SlateTraceRecorder } from './trace-recorder'

interface TraceRecorderUIProps {
  recorder: SlateTraceRecorder
  onReset?: () => void
  onClearToEmpty?: () => void
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    backgroundColor: '#1a1a2e',
    color: '#eee',
    padding: '16px',
    borderRadius: '8px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: '13px',
    zIndex: 9999,
    minWidth: '220px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '12px',
    borderBottom: '1px solid #333',
    paddingBottom: '8px',
  },
  title: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  recordingDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    animation: 'pulse 1.5s infinite',
  },
  stats: {
    display: 'flex',
    gap: '16px',
    marginBottom: '12px',
  },
  stat: {
    display: 'flex',
    flexDirection: 'column' as const,
  },
  statLabel: {
    fontSize: '10px',
    textTransform: 'uppercase' as const,
    color: '#888',
    letterSpacing: '0.5px',
  },
  statValue: {
    fontSize: '20px',
    fontWeight: 700,
    color: '#4CAF50',
  },
  buttons: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap' as const,
  },
  button: {
    padding: '6px 12px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 500,
    transition: 'all 0.2s',
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
    color: 'white',
  },
  secondaryButton: {
    backgroundColor: '#333',
    color: '#eee',
  },
  dangerButton: {
    backgroundColor: '#f44336',
    color: 'white',
  },
  minimizeButton: {
    background: 'none',
    border: 'none',
    color: '#888',
    cursor: 'pointer',
    fontSize: '16px',
    padding: '0',
  },
  minimized: {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    backgroundColor: '#1a1a2e',
    color: '#eee',
    padding: '8px 16px',
    borderRadius: '20px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: '13px',
    zIndex: 9999,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
}

export const TraceRecorderUI: React.FC<TraceRecorderUIProps> = ({
  recorder,
  onReset,
  onClearToEmpty,
}) => {
  const [operationCount, setOperationCount] = useState(recorder.operations.length)
  const [checkpointCount, setCheckpointCount] = useState(recorder.checkpoints.length)
  const [isRecording, setIsRecording] = useState(recorder.recording)
  const [isMinimized, setIsMinimized] = useState(false)
  const [showCurrentState, setShowCurrentState] = useState(false)

  // Update stats periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setOperationCount(recorder.operations.length)
      setCheckpointCount(recorder.checkpoints.length)
      setIsRecording(recorder.recording)
    }, 100)
    return () => clearInterval(interval)
  }, [recorder])

  const handlePauseResume = useCallback(() => {
    if (recorder.recording) {
      recorder.pause()
    } else {
      recorder.resume()
    }
    setIsRecording(recorder.recording)
  }, [recorder])

  const handleDownload = useCallback(() => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    recorder.downloadTrace(`slate-trace-${timestamp}.json`)
  }, [recorder])

  const handleReset = useCallback(() => {
    onReset?.()
  }, [onReset])

  const handleClearToEmpty = useCallback(() => {
    onClearToEmpty?.()
  }, [onClearToEmpty])

  const handleCopyToClipboard = useCallback(() => {
    navigator.clipboard.writeText(recorder.getTraceJSON()).then(() => {
      alert('Trace copied to clipboard!')
    })
  }, [recorder])

  const handleCopyCurrentState = useCallback(() => {
    navigator.clipboard.writeText(recorder.getCurrentStateJSON()).then(() => {
      alert('Current state copied to clipboard!')
    })
  }, [recorder])

  if (isMinimized) {
    return (
      <div style={styles.minimized} onClick={() => setIsMinimized(false)}>
        <span
          style={{
            ...styles.recordingDot,
            backgroundColor: isRecording ? '#4CAF50' : '#f44336',
          }}
        />
        <span>🎬 {operationCount} ops</span>
      </div>
    )
  }

  return (
    <>
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
          }
        `}
      </style>
      <div style={styles.container}>
        <div style={styles.header}>
          <h4 style={styles.title}>
            <span
              style={{
                ...styles.recordingDot,
                backgroundColor: isRecording ? '#4CAF50' : '#f44336',
              }}
            />
            Trace Recorder
          </h4>
          <button style={styles.minimizeButton} onClick={() => setIsMinimized(true)}>
            −
          </button>
        </div>

        <div style={styles.stats}>
          <div style={styles.stat}>
            <span style={styles.statLabel}>Operations</span>
            <span style={styles.statValue}>{operationCount}</span>
          </div>
          <div style={styles.stat}>
            <span style={styles.statLabel}>Checkpoints</span>
            <span style={styles.statValue}>{checkpointCount}</span>
          </div>
        </div>

        <div style={styles.buttons}>
          <button
            style={{
              ...styles.button,
              ...(isRecording ? styles.secondaryButton : styles.primaryButton),
            }}
            onClick={handlePauseResume}
          >
            {isRecording ? '⏸ Pause' : '▶ Resume'}
          </button>
          <button
            style={{ ...styles.button, ...styles.primaryButton }}
            onClick={handleDownload}
          >
            💾 Download
          </button>
          <button
            style={{ ...styles.button, ...styles.secondaryButton }}
            onClick={handleCopyToClipboard}
          >
            📋 Copy
          </button>
          <button
            style={{ ...styles.button, ...styles.primaryButton }}
            onClick={() => setShowCurrentState(!showCurrentState)}
          >
            👁 State
          </button>
          <button
            style={{ ...styles.button, ...styles.dangerButton }}
            onClick={handleReset}
          >
            � Reset
          </button>
          <button
            style={{ ...styles.button, ...styles.dangerButton }}
            onClick={handleClearToEmpty}
          >
            🗑 Clear
          </button>
        </div>
      </div>

      {showCurrentState && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '20px',
          }}
          onClick={() => setShowCurrentState(false)}
        >
          <div
            style={{
              backgroundColor: '#1a1a2e',
              color: '#eee',
              borderRadius: '8px',
              padding: '24px',
              maxWidth: '800px',
              maxHeight: '80vh',
              overflow: 'auto',
              fontFamily: 'monospace',
              fontSize: '12px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
                borderBottom: '1px solid #333',
                paddingBottom: '12px',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>
                Current Document State
              </h3>
              <button
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#888',
                  cursor: 'pointer',
                  fontSize: '20px',
                }}
                onClick={() => setShowCurrentState(false)}
              >
                ✕
              </button>
            </div>
            <pre
              style={{
                margin: 0,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                color: '#4CAF50',
              }}
            >
              {recorder.getCurrentStateJSON()}
            </pre>
            <div
              style={{
                marginTop: '16px',
                display: 'flex',
                gap: '8px',
              }}
            >
              <button
                style={{
                  ...styles.button,
                  ...styles.primaryButton,
                  flex: 1,
                }}
                onClick={handleCopyCurrentState}
              >
                📋 Copy State
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
