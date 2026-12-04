// Copyright (c) 2021 Michael Canady
// SPDX-License-Identifier: MIT

package batchapi

import (
	"fmt"
	"strconv"
	"strings"

	"github.com/michaeldcanady/servicenow-sdk-go/v2/core"
	internalhttp "github.com/michaeldcanady/servicenow-sdk-go/v2/internal/http"
	abstractions "github.com/microsoft/kiota-abstractions-go"
	"github.com/microsoft/kiota-abstractions-go/serialization"
)

// throwErrors returns error is provided req is an error
func throwErrors(req ServicedRequest) error {
	code, err := req.GetStatusCode()
	if err != nil {
		return err
	}

	if code == nil || *code < 400 {
		return nil
	}

	body, err := req.GetErrorMessage()
	if err != nil {
		return err
	}

	headers, err := req.GetHeaders()
	if err != nil {
		return err
	}

	contentType := getHTTPHeader(headers, internalhttp.HTTPHeaderContentType, "")

	var bodyBytes []byte
	if body != nil {
		bodyBytes = []byte(*body)
	}

	return buildItemError(*code, contentType, bodyBytes)
}

// resolveErrorFactory finds the error factory for a status code in Kiota's order: the exact
// status code, then the class wildcard (4XX or 5XX), then XXX.
func resolveErrorFactory(mappings abstractions.ErrorMappings, statusCode int64) serialization.ParsableFactory {
	if factory, ok := mappings[strconv.FormatInt(statusCode, 10)]; ok {
		return factory
	}
	if statusCode >= 400 && statusCode < 600 {
		if factory, ok := mappings[fmt.Sprintf("%dXX", statusCode/100)]; ok {
			return factory
		}
	}
	return mappings["XXX"]
}

// buildItemError returns the typed error for a failed batch item. If the body can't be parsed,
// it returns a generic ServiceNowError, because an error must never look like success.
func buildItemError(statusCode int64, contentType string, body []byte) error {
	factory := resolveErrorFactory(core.DefaultErrorMapping(), statusCode)
	if factory == nil {
		factory = core.CreateServiceNowErrorFromDiscriminatorValue
	}

	if contentType != "" && len(body) > 0 {
		if parsable, err := serialization.Deserialize(contentType, body, factory); err == nil {
			if itemErr, ok := parsable.(error); ok {
				return itemErr
			}
		}
	}

	return core.NewServiceNowError()
}

// serializeContent serializes the provided content using the provided ParsableFactory
func serializeContent[T serialization.Parsable](contentType string, content []byte, constructor serialization.ParsableFactory) (T, error) {
	var res T

	parseNodeFactory := serialization.DefaultParseNodeFactoryInstance
	parseNode, err := parseNodeFactory.GetRootParseNode(contentType, content)
	if err != nil {
		return res, err
	}

	result, err := parseNode.GetObjectValue(constructor)
	if err != nil {
		return res, err
	}

	typedResult, ok := result.(T)
	if !ok {
		return res, fmt.Errorf("result is not %T", res)
	}
	return typedResult, nil
}

// getHTTPHeader gets the requested header's value from a slice of RestRequestHeader
// nolint: unparam
func getHTTPHeader(headers []RestRequestHeader, httpHeader internalhttp.HTTPHeader, defaultValue string) string {
	for _, header := range headers {
		name, err := header.GetName()
		if err != nil {
			continue
		}

		if strings.EqualFold(*name, httpHeader.String()) {
			value, err := header.GetValue()
			if err == nil {
				return *value
			}
		}
	}
	return defaultValue
}
