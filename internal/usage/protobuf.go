package usage

import (
	"encoding/binary"
	"math"
	"strconv"
	"strings"
)

const maxPositiveInt64 = uint64(math.MaxInt64)

type parsedUsage struct {
	ModelEnum    uint64
	Input        uint64
	Thinking     uint64
	Output       uint64
	CacheRead    uint64
	CacheWrite   uint64
	Total        uint64
	HasUsageData bool
}

type parsedStepMetadata struct {
	TimestampMs       int64
	Usage             *parsedUsage
	FallbackModelEnum uint64
}

type parsedGenMetadata struct {
	StepIndices           []int
	ModelEnumNumeric      uint64
	ModelEnumPlaceholder  string
	ResponseModel         string
	Usage                 *parsedUsage
}

func varintToTokens(v uint64) uint64 {
	if v > maxPositiveInt64 {
		return 0
	}
	return v
}

func visitProtoFields(buf []byte, fn func(fieldNum uint32, wireType byte, varint uint64, bytesVal []byte)) {
	offset := 0
	for offset < len(buf) {
		tag, n := binary.Uvarint(buf[offset:])
		if n <= 0 {
			break
		}
		offset += n
		fieldNum := tag >> 3
		wireType := byte(tag & 0x07)
		if fieldNum == 0 || fieldNum > math.MaxUint32 {
			break
		}
		switch wireType {
		case 0:
			v, vn := binary.Uvarint(buf[offset:])
			if vn <= 0 {
				return
			}
			offset += vn
			fn(uint32(fieldNum), wireType, v, nil)
		case 1:
			if offset+8 > len(buf) {
				return
			}
			fn(uint32(fieldNum), wireType, 0, buf[offset:offset+8])
			offset += 8
		case 2:
			rawLen, ln := binary.Uvarint(buf[offset:])
			if ln <= 0 || rawLen > uint64(len(buf)-offset-ln) {
				return
			}
			offset += ln
			end := offset + int(rawLen)
			fn(uint32(fieldNum), wireType, 0, buf[offset:end])
			offset = end
		case 5:
			if offset+4 > len(buf) {
				return
			}
			fn(uint32(fieldNum), wireType, 0, buf[offset:offset+4])
			offset += 4
		default:
			return
		}
	}
}

func parsePackedVarints(buf []byte) []int {
	var out []int
	offset := 0
	for offset < len(buf) {
		v, n := binary.Uvarint(buf[offset:])
		if n <= 0 {
			break
		}
		offset += n
		if v <= maxPositiveInt64 {
			out = append(out, int(v))
		}
	}
	return out
}

func parseProtoTimestampMs(buf []byte) int64 {
	var secs uint64
	var nanos uint64
	var hasSecs bool
	visitProtoFields(buf, func(fieldNum uint32, wireType byte, v uint64, _ []byte) {
		if wireType != 0 {
			return
		}
		switch fieldNum {
		case 1:
			secs = v
			hasSecs = true
		case 2:
			nanos = v
		}
	})
	if !hasSecs || secs == 0 || secs > maxPositiveInt64 {
		return 0
	}
	return int64(secs)*1000 + int64(nanos/1_000_000)
}

func parseUsageProto(buf []byte) *parsedUsage {
	if len(buf) == 0 {
		return nil
	}
	var (
		modelEnum        uint64
		inputTokens      uint64
		rawCombined      uint64
		hasRawCombined   bool
		cacheWrite       uint64
		cacheRead        uint64
		thinkingTokens   uint64
		responseOutput   uint64
		hasResponseOut   bool
		sawRecognized    bool
	)
	visitProtoFields(buf, func(fieldNum uint32, wireType byte, v uint64, _ []byte) {
		if wireType != 0 {
			return
		}
		switch fieldNum {
		case 1:
			sawRecognized = true
			if v > 0 && v <= maxPositiveInt64 {
				modelEnum = v
			}
		case 2:
			sawRecognized = true
			inputTokens = varintToTokens(v)
		case 3:
			sawRecognized = true
			rawCombined = varintToTokens(v)
			hasRawCombined = true
		case 4:
			sawRecognized = true
			cacheWrite = varintToTokens(v)
		case 5:
			sawRecognized = true
			cacheRead = varintToTokens(v)
		case 6:
			sawRecognized = true
		case 9:
			sawRecognized = true
			thinkingTokens = varintToTokens(v)
		case 10:
			sawRecognized = true
			responseOutput = varintToTokens(v)
			hasResponseOut = true
		}
	})
	if !sawRecognized {
		return nil
	}
	var outputTokens uint64
	if hasResponseOut {
		outputTokens = responseOutput
	} else if hasRawCombined {
		if rawCombined > thinkingTokens {
			outputTokens = rawCombined - thinkingTokens
		}
	}
	total := inputTokens + outputTokens + thinkingTokens + cacheRead + cacheWrite
	return &parsedUsage{
		ModelEnum:    modelEnum,
		Input:        inputTokens,
		Thinking:     thinkingTokens,
		Output:       outputTokens,
		CacheRead:    cacheRead,
		CacheWrite:   cacheWrite,
		Total:        total,
		HasUsageData: total > 0,
	}
}

func parseStepMetadataProto(buf []byte) parsedStepMetadata {
	var out parsedStepMetadata
	visitProtoFields(buf, func(fieldNum uint32, wireType byte, v uint64, b []byte) {
		switch {
		case fieldNum == 1 && wireType == 2:
			if ts := parseProtoTimestampMs(b); ts > 0 {
				out.TimestampMs = ts
			}
		case fieldNum == 9 && wireType == 2:
			if u := parseUsageProto(b); u != nil {
				out.Usage = u
			}
		case fieldNum == 11 && wireType == 0:
			if v > 0 && v <= maxPositiveInt64 {
				out.FallbackModelEnum = v
			}
		}
	})
	return out
}

func parseGenMetadataProto(buf []byte) parsedGenMetadata {
	var out parsedGenMetadata
	visitProtoFields(buf, func(fieldNum uint32, wireType byte, v uint64, b []byte) {
		switch {
		case fieldNum == 2 && wireType == 2:
			out.StepIndices = append(out.StepIndices, parsePackedVarints(b)...)
		case fieldNum == 2 && wireType == 0:
			if v <= maxPositiveInt64 {
				out.StepIndices = append(out.StepIndices, int(v))
			}
		case fieldNum == 1 && wireType == 2:
			visitProtoFields(b, func(innerField uint32, innerWire byte, iv uint64, ib []byte) {
				switch {
				case innerField == 3 && innerWire == 0:
					if iv > 0 && iv <= maxPositiveInt64 {
						out.ModelEnumNumeric = iv
					}
				case innerField == 4 && innerWire == 2:
					if u := parseUsageProto(ib); u != nil {
						out.Usage = u
					}
				case innerField == 19 && innerWire == 2:
					if s := strings.TrimSpace(string(ib)); s != "" {
						out.ResponseModel = s
					}
				case innerField == 20 && innerWire == 2:
					var key, val string
					visitProtoFields(ib, func(kvField uint32, kvWire byte, _ uint64, kvb []byte) {
						if kvWire != 2 {
							return
						}
						if kvField == 1 {
							key = string(kvb)
						} else if kvField == 2 {
							val = strings.TrimSpace(string(kvb))
						}
					})
					if key == "model_enum" && val != "" {
						out.ModelEnumPlaceholder = val
					}
				}
			})
		}
	})
	return out
}

var builtinModelEnums = map[string]string{
	"246": "Gemini 2.5 Pro", "327": "Gemini 2.5 Pro", "331": "Gemini 2.5 Pro",
	"281": "Claude Sonnet 4", "282": "Claude Sonnet 4",
	"290": "Claude Opus 4", "291": "Claude Opus 4",
	"312": "Gemini 2.5 Flash", "313": "Gemini 2.5 Flash", "329": "Gemini 2.5 Flash", "332": "Gemini 2.5 Flash",
	"330": "Gemini 2.5 Flash Lite",
	"333": "Claude Sonnet 4.5", "334": "Claude Sonnet 4.5",
	"340": "Claude Haiku 4.5", "341": "Claude Haiku 4.5",
	"342": "GPT-OSS 120B", "MODEL_OPENAI_GPT_OSS_120B_MEDIUM": "GPT-OSS 120B",
	"1007": "Gemini 3 Pro", "MODEL_PLACEHOLDER_M7": "Gemini 3 Pro",
	"1008": "Gemini 3 Pro", "MODEL_PLACEHOLDER_M8": "Gemini 3 Pro",
	"1012": "Claude Opus 4.5", "MODEL_PLACEHOLDER_M12": "Claude Opus 4.5",
	"1018": "Gemini 3 Flash", "MODEL_PLACEHOLDER_M18": "Gemini 3 Flash",
	"1026": "Claude Opus 4.6", "MODEL_PLACEHOLDER_M26": "Claude Opus 4.6",
	"1035": "Claude Sonnet 4.6", "MODEL_PLACEHOLDER_M35": "Claude Sonnet 4.6",
	"1036": "Gemini 3.1 Pro", "MODEL_PLACEHOLDER_M36": "Gemini 3.1 Pro",
	"1037": "Gemini 3.1 Pro", "MODEL_PLACEHOLDER_M37": "Gemini 3.1 Pro",
	"1318": "Gemini 3.8 Flash", "1319": "Gemini 3.8 Flash", "1320": "Gemini 3.8 Flash",
	"MODEL_PLACEHOLDER_M318": "Gemini 3.8 Flash", "MODEL_PLACEHOLDER_M319": "Gemini 3.8 Flash", "MODEL_PLACEHOLDER_M320": "Gemini 3.8 Flash",
	"1322": "Gemini 3.8 Flash", "MODEL_PLACEHOLDER_M322": "Gemini 3.8 Flash",
	"1400": "Claude Opus 5.5", "1401": "Claude Opus 5.5", "1402": "Claude Opus 5.5",
	"MODEL_PLACEHOLDER_M400": "Claude Opus 5.5", "MODEL_PLACEHOLDER_M401": "Claude Opus 5.5", "MODEL_PLACEHOLDER_M402": "Claude Opus 5.5",
	"1403": "Claude Sonnet 5.5", "1404": "Claude Sonnet 5.5", "1405": "Claude Sonnet 5.5",
	"MODEL_PLACEHOLDER_M403": "Claude Sonnet 5.5", "MODEL_PLACEHOLDER_M404": "Claude Sonnet 5.5", "MODEL_PLACEHOLDER_M405": "Claude Sonnet 5.5",
	"1417": "Gemini 4 Argon", "1418": "Gemini 4 Argon", "1419": "Gemini 4 Argon",
	"MODEL_PLACEHOLDER_M417": "Gemini 4 Argon", "MODEL_PLACEHOLDER_M418": "Gemini 4 Argon", "MODEL_PLACEHOLDER_M419": "Gemini 4 Argon",
	"1427": "Gemini 4 Carbon", "1670": "Gemini 4 Carbon",
	"MODEL_PLACEHOLDER_M427": "Gemini 4 Carbon", "MODEL_PLACEHOLDER_M670": "Gemini 4 Carbon",
	"1437": "Gemini 4 Neon", "1438": "Gemini 4 Neon",
	"MODEL_PLACEHOLDER_M437": "Gemini 4 Neon", "MODEL_PLACEHOLDER_M438": "Gemini 4 Neon",
	"1525": "Gemini 4 Hydrogen", "1526": "Gemini 4 Hydrogen", "1527": "Gemini 4 Hydrogen", "1528": "Gemini 4 Hydrogen",
	"1530": "Gemini 4 Hydrogen", "1531": "Gemini 4 Hydrogen", "1578": "Gemini 4 Hydrogen",
	"MODEL_PLACEHOLDER_M525": "Gemini 4 Hydrogen", "MODEL_PLACEHOLDER_M526": "Gemini 4 Hydrogen", "MODEL_PLACEHOLDER_M527": "Gemini 4 Hydrogen",
	"MODEL_PLACEHOLDER_M528": "Gemini 4 Hydrogen", "MODEL_PLACEHOLDER_M530": "Gemini 4 Hydrogen", "MODEL_PLACEHOLDER_M531": "Gemini 4 Hydrogen",
	"MODEL_PLACEHOLDER_M578": "Gemini 4 Hydrogen",
	"1667": "Gemini Pro Orchestrator", "MODEL_PLACEHOLDER_M667": "Gemini Pro Orchestrator",
	"1668": "Gemini Argon Orchestrator", "1681": "Gemini Argon Orchestrator",
	"MODEL_PLACEHOLDER_M668": "Gemini Argon Orchestrator", "MODEL_PLACEHOLDER_M681": "Gemini Argon Orchestrator",
	"1669": "Gemini Flash Worker", "MODEL_PLACEHOLDER_M669": "Gemini Flash Worker",
}

func resolveModelName(responseModel, placeholder string, numericEnum uint64) string {
	if placeholder != "" {
		if name, ok := builtinModelEnums[placeholder]; ok {
			return name
		}
	}
	if numericEnum > 0 {
		if name, ok := builtinModelEnums[strconv.FormatUint(numericEnum, 10)]; ok {
			return name
		}
	}
	if responseModel != "" {
		if name, ok := builtinModelEnums[responseModel]; ok {
			return name
		}
		return formatResponseModel(responseModel)
	}
	if placeholder != "" {
		return placeholder
	}
	if numericEnum > 0 {
		return "Model #" + strconv.FormatUint(numericEnum, 10)
	}
	return "Unknown"
}

func formatResponseModel(raw string) string {
	s := strings.TrimSpace(raw)
	if idx := strings.LastIndex(s, "/"); idx >= 0 && idx < len(s)-1 {
		s = s[idx+1:]
	}
	return s
}
