// Copyright (c) 2021 Michael Canady
// SPDX-License-Identifier: MIT

package credentials

import (
	"context"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
	"github.com/stretchr/testify/require"
)

func TestAuthorizationCodeFlow_Acquire_Contexts(t *testing.T) {
	var resultCtx, shutdownCtx context.Context
	var shutdownCtxErr error
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	server := &mockAuthorizationCodeServer{}
	server.On("GetAddr").Return("http://localhost:5001")
	server.On("Result", mock.Anything).Run(func(args mock.Arguments) {
		resultCtx = args.Get(0).(context.Context)
		// The caller gives up while the flow is running.
		cancel()
	}).Return("code", "state", nil)
	server.On("Shutdown", mock.Anything).Run(func(args mock.Arguments) {
		shutdownCtx = args.Get(0).(context.Context)
		shutdownCtxErr = shutdownCtx.Err()
	}).Return(nil)

	token := &AccessToken{}
	flow := newAuthorizationCodeFlow(0, func() string { return "state" }, func(string) error { return nil }, authCodeTestServerFactory(server))

	got, err := flow.acquire(ctx, &authCodeTestClient{authURL: "https://example.com/auth", acquireToken: token})

	require.NoError(t, err)
	assert.Same(t, token, got)

	// The wait for the browser callback gets the whole acquisition timeout,
	// not the redirect server shutdown timeout.
	deadline, ok := resultCtx.Deadline()
	require.True(t, ok)
	assert.InDelta(t, authorizationCodeTimeout, time.Until(deadline), float64(time.Second))

	// The shutdown context is still live after the caller cancels.
	require.NoError(t, shutdownCtxErr)
	deadline, ok = shutdownCtx.Deadline()
	require.True(t, ok)
	assert.LessOrEqual(t, time.Until(deadline), authorizationCodeShutdownTimeout)
}

func TestAuthorizationCodeFlow_Acquire_Serialized(t *testing.T) {
	var running, overlaps atomic.Int32

	serverFactory := func(_ string, _ int) (AuthorizationCodeServer, error) {
		if running.Add(1) > 1 {
			overlaps.Add(1)
		}
		server := &mockAuthorizationCodeServer{}
		server.On("GetAddr").Return("http://localhost:5001")
		server.On("Result", mock.Anything).After(10*time.Millisecond).Return("code", "state", nil)
		server.On("Shutdown", mock.Anything).Run(func(mock.Arguments) { running.Add(-1) }).Return(nil)
		return server, nil
	}
	flow := newAuthorizationCodeFlow(0, nil, func(string) error { return nil }, serverFactory)

	var wg sync.WaitGroup
	for range 5 {
		wg.Go(func() {
			_, err := flow.acquire(context.Background(), &authCodeTestClient{authURL: "https://example.com/auth", acquireToken: &AccessToken{}})
			assert.NoError(t, err)
		})
	}
	wg.Wait()

	assert.Zero(t, overlaps.Load())
}
