local Skim = dofile "parse_skim.lua"
local interpret = dofile "interpret_skim.lua"

function stringify(val, it)
    if type(val) == "number" then
        return tostring(val)
    elseif type(val) == "nil" or type(val) == "string" and val == "" then
        return "_"
    elseif type(val) == "table" and val.o then
        return string.format("(function of %s)", val.l.s)
    elseif type(val) == "table" then
        return string.format("%s%s %s%s", it and "" or "[", stringify(val[1]), stringify(val[2], true), it and "" or "]")
    else
        return "?"
    end
end

if arg[1] then
    print(stringify(interpret(Skim.fullparse(arg[1]))))
elseif os.execute("tty >/dev/null") then
    io.write "> "
    io.flush()
    local gv = {}
    local queue = ""
    for il in io.lines() do
        if not il:match("^%s*#") then
            local tl = Skim.tokenise(il)
            if #tl > 0 then
                local ltt = tl[#tl].t
                if (ltt >= 2 and ltt <= 13 and ltt ~= 5) or ltt == 16 then
                    queue = queue .. " " .. il
                    io.write "(...) "
                    io.flush()
                else
                    local s, v = pcall(function() return interpret(Skim.fullparse(queue .. " " .. il), gv) end)
                    if s then
                        print(stringify(v))
                        gv["_"] = v
                    else
                        print(v)
                    end
                    queue = ""
                    io.write "> "
                    io.flush()
                end
            end
        end
    end
else
    local isc = ""
    for il in io.lines() do
        if not il:match("^%s*#") then isc = isc .. " " .. il end
    end
    print(stringify(interpret(Skim.fullparse(isc))))
end
