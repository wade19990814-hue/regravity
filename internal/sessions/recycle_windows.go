//go:build windows

package sessions

import (
	"fmt"
	"path/filepath"
	"syscall"
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	shell32             = windows.NewLazySystemDLL("shell32.dll")
	procSHFileOperation = shell32.NewProc("SHFileOperationW")
)

const (
	foDelete          = 0x0003
	fofSilent         = 0x0004
	fofNoConfirmation = 0x0010
	fofAllowUndo      = 0x0040
	fofNoErrorUI      = 0x0400
)

type shFileOpStruct struct {
	hwnd                  uintptr
	wFunc                 uint32
	pFrom                 *uint16
	pTo                   *uint16
	fFlags                uint16
	fAnyOperationsAborted int32
	hNameMappings         uintptr
	lpszProgressTitle     *uint16
}

// movePathsToRecycleBin sends one or more existing paths to the Windows Recycle Bin.
func movePathsToRecycleBin(paths []string) error {
	if len(paths) == 0 {
		return nil
	}
	var utf16Buf []uint16
	for _, p := range paths {
		abs, err := filepath.Abs(p)
		if err != nil {
			return err
		}
		encoded, err := syscall.UTF16FromString(abs)
		if err != nil {
			return err
		}
		utf16Buf = append(utf16Buf, encoded...)
	}
	// SHFileOperation requires double-NUL termination.
	utf16Buf = append(utf16Buf, 0)

	op := shFileOpStruct{
		wFunc:  foDelete,
		pFrom:  &utf16Buf[0],
		fFlags: fofAllowUndo | fofNoConfirmation | fofSilent | fofNoErrorUI,
	}
	r1, _, _ := procSHFileOperation.Call(uintptr(unsafe.Pointer(&op)))
	if r1 != 0 || op.fAnyOperationsAborted != 0 {
		return fmt.Errorf("无法移入回收站（可能正在被 Antigravity 占用，代码 0x%x）", r1)
	}
	return nil
}
