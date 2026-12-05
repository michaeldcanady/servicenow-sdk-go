// Copyright (c) 2021 Michael Canady
// SPDX-License-Identifier: MIT

package batchapi

import (
	"errors"
	"fmt"
	"sync/atomic"
	"testing"

	"github.com/michaeldcanady/servicenow-sdk-go/v2/core"
	"github.com/michaeldcanady/servicenow-sdk-go/v2/internal"
	internalhttp "github.com/michaeldcanady/servicenow-sdk-go/v2/internal/http"
	"github.com/michaeldcanady/servicenow-sdk-go/v2/internal/mocking"
	abstractions "github.com/microsoft/kiota-abstractions-go"
	"github.com/microsoft/kiota-abstractions-go/serialization"
	jsonserialization "github.com/microsoft/kiota-serialization-json-go"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/mock"
	"github.com/stretchr/testify/require"
)

// deserializerRegistrations makes each registered content type unique. Kiota's
// RegisterDefaultDeserializer keeps the FIRST factory registered for a content type and
// silently ignores later ones, and the registry is a process-wide singleton. Reusing a fixed
// content type therefore breaks these tests on a repeat run (go test -count=2), because the
// stale factory from the previous run stays registered and the fresh mock is never called.
var deserializerRegistrations atomic.Uint64

// uniqueContentType returns a content type no previous registration has claimed.
func uniqueContentType(name string) string {
	return fmt.Sprintf("application/json-%s-%d", name, deserializerRegistrations.Add(1))
}

func TestThrowErrors(t *testing.T) {
	tests := []struct {
		name        string
		setup       func(m *MockServicedRequest)
		expectedErr bool

		// wantServiceNowError asserts that the error is a *core.ServiceNowError.
		wantServiceNowError bool
	}{
		{
			name: "No Error",
			setup: func(m *MockServicedRequest) {
				m.On("GetStatusCode").Return(internal.ToPointer(int64(200)), nil)
			},
			expectedErr: false,
		},
		{
			name: "Status Error",
			setup: func(m *MockServicedRequest) {
				m.On("GetStatusCode").Return((*int64)(nil), errors.New("status error"))
			},
			expectedErr: true,
		},
		{
			name: "Nil status",
			setup: func(m *MockServicedRequest) {
				m.On("GetStatusCode").Return((*int64)(nil), nil)
			},
			expectedErr: false,
		},
		{
			name: "Status below 400",
			setup: func(m *MockServicedRequest) {
				m.On("GetStatusCode").Return(internal.ToPointer(int64(399)), nil)
			},
			expectedErr: false,
		},
		{
			name: "Empty body",
			setup: func(m *MockServicedRequest) {
				m.On("GetStatusCode").Return(internal.ToPointer(int64(400)), nil)
				m.On("GetErrorMessage").Return((*string)(nil), nil)
				m.On("GetHeaders").Return([]RestRequestHeader{}, nil)
			},
			expectedErr:         true,
			wantServiceNowError: true,
		},
		{
			name: "Mapped Error",
			setup: func(m *MockServicedRequest) {
				m.On("GetStatusCode").Return(internal.ToPointer(int64(400)), nil)
				m.On("GetErrorMessage").Return(internal.ToPointer(`{"error":"bad"}`), nil)
				m.On("GetHeaders").Return([]RestRequestHeader{}, nil)
			},
			expectedErr:         true,
			wantServiceNowError: true,
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			m := NewMockServicedRequest()
			test.setup(m)

			err := throwErrors(m)
			if test.expectedErr {
				require.Error(t, err)
				if test.wantServiceNowError {
					var target *core.ServiceNowError
					require.ErrorAs(t, err, &target)
				}
			} else {
				assert.NoError(t, err)
			}
		})
	}
}

func TestSerializeContent(t *testing.T) {
	tests := []struct {
		name string
		test func(*testing.T)
	}{
		{
			name: "Successful",
			test: func(t *testing.T) {
				contentType := uniqueContentType("shared-test-successful")

				strct := mocking.NewMockParsableFactory()
				factory := strct.Factory

				parseNode := mocking.NewMockParseNode()
				parseNode.On("GetObjectValue", mock.AnythingOfType("serialization.ParsableFactory")).Return(mocking.NewMockParsable(), nil)

				parseNodeFactory := mocking.NewMockParseNodeFactory()
				parseNodeFactory.On("GetValidContentType").Return(contentType, nil)
				parseNodeFactory.On("GetRootParseNode", contentType, []byte{}).Return(parseNode, nil)

				abstractions.RegisterDefaultDeserializer(func() serialization.ParseNodeFactory { return parseNodeFactory })

				parsable, err := serializeContent[*mocking.MockParsable](contentType, []byte{}, factory)
				require.NoError(t, err)
				assert.Equal(t, mocking.NewMockParsable(), parsable)

				parseNode.AssertExpectations(t)
				parseNodeFactory.AssertExpectations(t)
			},
		},
		{
			name: "No content type",
			test: func(t *testing.T) {
				const contentType = ""

				strct := mocking.NewMockParsableFactory()
				factory := strct.Factory

				parsable, err := serializeContent[*mocking.MockParsable](contentType, []byte{}, factory)
				assert.Equal(t, errors.New("contentType is required"), err)
				assert.Nil(t, parsable)
			},
		},
		{
			name: "Bad content",
			test: func(t *testing.T) {
				contentType := uniqueContentType("shared-test-bad-content")

				strct := mocking.NewMockParsableFactory()
				factory := strct.Factory

				parseNode := mocking.NewMockParseNode()
				parseNode.On("GetObjectValue", mock.AnythingOfType("serialization.ParsableFactory")).Return((*mocking.MockParsable)(nil), errors.New("bad content"))

				parseNodeFactory := mocking.NewMockParseNodeFactory()
				parseNodeFactory.On("GetValidContentType").Return(contentType, nil)
				parseNodeFactory.On("GetRootParseNode", contentType, []byte{}).Return(parseNode, nil)

				abstractions.RegisterDefaultDeserializer(func() serialization.ParseNodeFactory { return parseNodeFactory })

				parsable, err := serializeContent[*mocking.MockParsable](contentType, []byte{}, factory)
				assert.Equal(t, errors.New("bad content"), err)
				assert.Nil(t, parsable)
			},
		},
		{
			name: "differing type",
			test: func(t *testing.T) {
				contentType := uniqueContentType("shared-test-differing-type")

				strct := mocking.NewMockParsableFactory()
				factory := strct.Factory

				parseNode := mocking.NewMockParseNode()
				parseNode.On("GetObjectValue", mock.AnythingOfType("serialization.ParsableFactory")).Return(mocking.NewMockParsable(), nil)

				parseNodeFactory := mocking.NewMockParseNodeFactory()
				parseNodeFactory.On("GetValidContentType").Return(contentType, nil)
				parseNodeFactory.On("GetRootParseNode", contentType, []byte{}).Return(parseNode, nil)

				abstractions.RegisterDefaultDeserializer(func() serialization.ParseNodeFactory { return parseNodeFactory })

				parsable, err := serializeContent[*core.MainError](contentType, []byte{}, factory)
				assert.Equal(t, errors.New("result is not *core.MainError"), err)
				assert.Nil(t, parsable)
			},
		},
	}

	for _, test := range tests {
		t.Run(test.name, test.test)
	}
}

func TestGetHTTPHeader(t *testing.T) {
	tests := []struct {
		name string
		test func(*testing.T)
	}{
		{
			name: "Successful",
			test: func(t *testing.T) {
				header := mocking.NewMockBatchHeader()
				header.On("GetName").Return(internal.ToPointer(internalhttp.HTTPHeaderContentType.String()), nil)
				header.On("GetValue").Return(internal.ToPointer("application/json"), nil)
				headers := []RestRequestHeader{header}
				defaultValue := ""
				value := getHTTPHeader(headers, internalhttp.HTTPHeaderContentType, defaultValue)
				assert.Equal(t, "application/json", value)
			},
		},
		{
			name: "Not Found",
			test: func(t *testing.T) {
				headers := []RestRequestHeader{}
				defaultValue := "default"
				value := getHTTPHeader(headers, internalhttp.HTTPHeaderContentType, defaultValue)
				assert.Equal(t, defaultValue, value)
			},
		},
		{
			name: "Name Error",
			test: func(t *testing.T) {
				header := mocking.NewMockBatchHeader()
				header.On("GetName").Return((*string)(nil), errors.New("no name"))
				header.On("GetValue").Return(internal.ToPointer("application/json"), nil)
				headers := []RestRequestHeader{header}
				defaultValue := ""
				value := getHTTPHeader(headers, internalhttp.HTTPHeaderContentType, defaultValue)
				assert.Equal(t, defaultValue, value)
			},
		},
	}

	for _, test := range tests {
		t.Run(test.name, test.test)
	}
}

func TestThrowErrors_TypedErrors(t *testing.T) {
	contentType := uniqueContentType("throw-errors-typed")
	// The real JSON factory accepts only application/json, so a unique content type needs a delegate.
	serialization.DefaultParseNodeFactoryInstance.ContentTypeAssociatedFactories[contentType] = jsonDelegateFactory{}
	t.Cleanup(func() {
		delete(serialization.DefaultParseNodeFactoryInstance.ContentTypeAssociatedFactories, contentType)
	})

	newRequest := func(status int64, body string, ct string) *MockServicedRequest {
		m := NewMockServicedRequest()
		m.On("GetStatusCode").Return(internal.ToPointer(status), nil)
		m.On("GetErrorMessage").Return(internal.ToPointer(body), nil)
		name, value := "Content-Type", ct
		header := NewRestRequestHeader()
		require.NoError(t, header.SetName(&name))
		require.NoError(t, header.SetValue(&value))
		m.On("GetHeaders").Return([]RestRequestHeader{header}, nil)
		return m
	}

	t.Run("404 is NotFoundError", func(t *testing.T) {
		err := throwErrors(newRequest(404, `{"error":{"message":"missing"}}`, contentType))
		var target *core.NotFoundError
		assert.ErrorAs(t, err, &target)
	})
	t.Run("500 is ServerError", func(t *testing.T) {
		err := throwErrors(newRequest(500, `{"error":{"message":"boom"}}`, contentType))
		var target *core.ServerError
		assert.ErrorAs(t, err, &target)
	})
	t.Run("418 is generic ServiceNowError", func(t *testing.T) {
		err := throwErrors(newRequest(418, `{"error":{"message":"teapot"}}`, contentType))
		var target *core.ServiceNowError
		assert.ErrorAs(t, err, &target)
	})
	t.Run("unparsable body is generic ServiceNowError", func(t *testing.T) {
		err := throwErrors(newRequest(404, `not json`, contentType))
		var target *core.ServiceNowError
		require.ErrorAs(t, err, &target)
		var notFound *core.NotFoundError
		assert.NotErrorAs(t, err, &notFound)
	})
	t.Run("empty content type is generic ServiceNowError", func(t *testing.T) {
		err := throwErrors(newRequest(404, `{}`, ""))
		var target *core.ServiceNowError
		assert.ErrorAs(t, err, &target)
	})
}

// jsonDelegateFactory parses any content type it receives as application/json.
type jsonDelegateFactory struct{}

func (jsonDelegateFactory) GetValidContentType() (string, error) { return "application/json", nil }

func (jsonDelegateFactory) GetRootParseNode(_ string, content []byte) (serialization.ParseNode, error) {
	return jsonserialization.NewJsonParseNodeFactory().GetRootParseNode("application/json", content)
}

func TestResolveErrorFactory(t *testing.T) {
	marker := func(name string) serialization.ParsableFactory {
		return func(serialization.ParseNode) (serialization.Parsable, error) {
			return nil, errors.New(name)
		}
	}
	name := func(f serialization.ParsableFactory) string {
		if f == nil {
			return "nil"
		}
		_, err := f(nil)
		return err.Error()
	}
	mappings := abstractions.ErrorMappings{
		"404": marker("exact"),
		"4XX": marker("4XX"),
		"5XX": marker("5XX"),
		"XXX": marker("XXX"),
	}

	tests := []struct {
		name     string
		mappings abstractions.ErrorMappings
		status   int64
		want     string
	}{
		{name: "exact code wins over the class wildcard", mappings: mappings, status: 404, want: "exact"},
		{name: "4xx falls back to 4XX", mappings: mappings, status: 418, want: "4XX"},
		{name: "5xx falls back to 5XX", mappings: mappings, status: 503, want: "5XX"},
		{name: "other class falls back to XXX", mappings: mappings, status: 302, want: "XXX"},
		{name: "class wildcard wins over XXX", mappings: abstractions.ErrorMappings{"5XX": marker("5XX"), "XXX": marker("XXX")}, status: 500, want: "5XX"},
		{name: "no mapping returns nil", mappings: abstractions.ErrorMappings{}, status: 500, want: "nil"},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			assert.Equal(t, test.want, name(resolveErrorFactory(test.mappings, test.status)))
		})
	}
}
