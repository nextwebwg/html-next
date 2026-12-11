from ctypes import *
import json
from pathlib import Path

icu = CDLL("/usr/lib/libicucore.A.dylib")
error = POINTER(c_int32)
uchar = POINTER(c_uint16)

def bind(name, result, *params):
    f = getattr(icu, name)
    f.restype, f.argtypes = result, params
    return f

def ustr(text):
    raw = text.encode("utf-16-le")
    return (c_uint16 * (len(raw) // 2)).from_buffer_copy(raw)

def utext(ptr, size):
    return string_at(ptr, size * 2).decode("utf-16-le")

def version(name, with_status=False):
    out = (c_uint8 * 4)()
    if with_status:
        status = c_int32(0)
        bind(name, None, POINTER(c_uint8), error)(out, byref(status))
        assert status.value <= 0, (name, status.value)
    else:
        bind(name, None, POINTER(c_uint8))(out)
    return ".".join(map(str, out))

def number(unit, width, locale, decimal, sign="never"):
    skeleton = ustr(f"sign-{sign} group-auto measure-unit/duration-{unit} unit-width-{width} integer-width/*0 .###")
    locale = locale.encode("ascii")
    status = c_int32()
    fmt = bind("unumf_openForSkeletonAndLocale",c_void_p,uchar,c_int32,c_char_p,error)(skeleton,len(skeleton),locale,byref(status))
    res = bind("unumf_openResult",c_void_p,error)(byref(status))
    pos = bind("ucfpos_open",c_void_p,error)(byref(status))
    assert fmt and res and pos and status.value <= 0, status.value
    try:
        bind("unumf_formatDecimal",None,c_void_p,c_char_p,c_int32,c_void_p,error)(fmt,decimal,len(decimal),res,byref(status))
        value = bind("unumf_resultAsValue",c_void_p,c_void_p,error)(res,byref(status))
        length = c_int32()
        ptr = bind("ufmtval_getString",uchar,c_void_p,POINTER(c_int32),error)(value,byref(length),byref(status))
        assert status.value <= 0, status.value
        rendered = utext(ptr, length.value)
        fields = []
        advance = bind("ufmtval_nextPosition",c_int8,c_void_p,c_void_p,error)
        indexes = bind("ucfpos_getIndexes",None,c_void_p,POINTER(c_int32),POINTER(c_int32),error)
        get_field = bind("ucfpos_getField",c_int32,c_void_p,error)
        while advance(value,pos,byref(status)):
            start, end = c_int32(), c_int32()
            indexes(pos,byref(start),byref(end),byref(status))
            fields.append({"field":get_field(pos,byref(status)), "start":start.value, "end":end.value, "text":rendered[start.value:end.value]})
        return {"locale":locale.decode(),"unit":unit,"width":width,"number":decimal.decode(),"text":rendered,"fields":fields}
    finally:
        bind("ucfpos_close",None,c_void_p)(pos)
        bind("unumf_closeResult",None,c_void_p)(res)
        bind("unumf_close",None,c_void_p)(fmt)

def date(skeleton, locale):
    status = c_int32()
    chars = ustr(skeleton)
    locale = locale.encode("ascii")
    generator = bind("udatpg_open",c_void_p,c_char_p,error)(locale,byref(status))
    assert generator and status.value <= 0, status.value
    buffer = (c_uint16 * 128)()
    try:
        best = bind("udatpg_getBestPatternWithOptions",c_int32,c_void_p,uchar,c_int32,c_uint32,uchar,c_int32,error)
        pattern_length = best(generator,chars,len(chars),1<<11,buffer,len(buffer),byref(status))
        assert status.value <= 0 and 0 < pattern_length < len(buffer), status.value
        pattern = utext(buffer,pattern_length)
        zone = ustr("UTC")
        fmt = bind("udat_open",c_void_p,c_int32,c_int32,c_char_p,uchar,c_int32,uchar,c_int32,error)(-2,-2,locale,zone,len(zone),buffer,pattern_length,byref(status))
        assert fmt and status.value <= 0, status.value
        try:
            output_length = bind("udat_formatForFields",c_int32,c_void_p,c_double,uchar,c_int32,c_void_p,error)(fmt,1709210096789,buffer,len(buffer),None,byref(status))
            assert status.value <= 0 and 0 < output_length < len(buffer), status.value
            return {"locale":locale.decode(),"skeleton":skeleton,"pattern":pattern,"text":utext(buffer,output_length)}
        finally:
            bind("udat_close",None,c_void_p)(fmt)
    finally:
        bind("udatpg_close",None,c_void_p)(generator)

def unit_list(groups, locale):
    buffers = [ustr(text) for text in groups]
    strings = (uchar * len(buffers))(*(cast(buffer, uchar) for buffer in buffers))
    lengths = (c_int32 * len(buffers))(*(len(buffer) for buffer in buffers))
    status = c_int32()
    formatter = bind("ulistfmt_openForType", c_void_p, c_char_p, c_int32, c_int32, error)(locale, 2, 2, byref(status))
    result = bind("ulistfmt_openResult", c_void_p, error)(byref(status))
    position = bind("ucfpos_open", c_void_p, error)(byref(status))
    assert formatter and result and position and status.value <= 0, status.value
    try:
        bind("ulistfmt_formatStringsToResult", None, c_void_p, POINTER(uchar), POINTER(c_int32), c_int32, c_void_p, error)(
            formatter, strings, lengths, len(buffers), result, byref(status))
        value = bind("ulistfmt_resultAsValue", c_void_p, c_void_p, error)(result, byref(status))
        length = c_int32()
        pointer = bind("ufmtval_getString", uchar, c_void_p, POINTER(c_int32), error)(value, byref(length), byref(status))
        assert status.value <= 0 and pointer, status.value
        spans = []
        advance = bind("ufmtval_nextPosition", c_int8, c_void_p, c_void_p, error)
        category = bind("ucfpos_getCategory", c_int32, c_void_p, error)
        field = bind("ucfpos_getField", c_int32, c_void_p, error)
        indexes = bind("ucfpos_getIndexes", None, c_void_p, POINTER(c_int32), POINTER(c_int32), error)
        while advance(value, position, byref(status)):
            if category(position, byref(status)) == 3 and field(position, byref(status)) == 1:
                start, end = c_int32(), c_int32()
                indexes(position, byref(start), byref(end), byref(status))
                spans.append([start.value, end.value])
        assert status.value <= 0 and len(spans) == len(groups), (status.value, spans)
        return {"text": utext(pointer, length.value), "unitListElementSpans": spans}
    finally:
        bind("ucfpos_close", None, c_void_p)(position)
        bind("ulistfmt_closeResult", None, c_void_p)(result)
        bind("ulistfmt_close", None, c_void_p)(formatter)

fixtures = json.loads(Path("packages/html-next-dotnet/tests/fixtures/duration-formatting.json").read_text())
narrow = next(item for item in fixtures if item["name"] == "ar-EG narrow format")
units = ["years", "months", "weeks", "days", "hours", "minutes", "seconds", "milliseconds", "microseconds", "nanoseconds"]
numbers = [number(unit[:-1], "narrow", "ar_EG", str(narrow["value"][unit]).encode("ascii"), "auto" if index == 0 else "never")
           for index, unit in enumerate(units)]

result = {
    "library":icu._name,
    "icuVersion":version("u_getVersion"),
    "dataVersion":version("u_getDataVersion", True),
    "cldrVersion":version("ulocdata_getCLDRVersion", True),
    "arabicNarrowDuration": {**unit_list([item["text"] for item in numbers], b"ar_EG"), "unitNumberFields": numbers},
    "numberSamples":[number("day","narrow","ar_EG",b"4"),number("day","short","ar_EG",b"4"),number("day","narrow","en_US",b"4")],
    "dateSamples":[date("MMMMMEEEEE","en_US"),date("yMMMMdEEEEGGG","en_US")],
}
print(json.dumps(result, ensure_ascii=False, indent=2))
