// Copyright (c) 2021 Michael Canady
// SPDX-License-Identifier: MIT

package credentials

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"github.com/michaeldcanady/servicenow-sdk-go/v2/internal/oauth2/pkce"
)

func TestGeneratePKCEChallenge(t *testing.T) {
	tests := []struct {
		name          string
		method        pkce.Method
		wantChallenge bool
		wantVerifier  bool
		wantErr       string
	}{
		{name: "unset method returns empty values", method: pkce.MethodUnset},
		{name: "S256 returns a challenge and its verifier", method: pkce.MethodS256, wantChallenge: true, wantVerifier: true},
		{name: "verifier is returned when the challenge fails", method: pkce.Method(99), wantVerifier: true, wantErr: "unsupported PKCE method"},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			challenge, verifier, err := generatePKCEChallenge(test.method)

			if test.wantErr == "" {
				require.NoError(t, err)
			} else {
				require.ErrorContains(t, err, test.wantErr)
			}
			assert.Equal(t, test.wantChallenge, challenge != "")
			assert.Equal(t, test.wantVerifier, verifier != "")
		})
	}
}
