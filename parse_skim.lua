Skim = {
    tokens = {
        { s = "%s+", p = -1 },
        { s = ":=", p = 9 },
        { s = "=>", p = 8 },
        { s = "==", p = 5 },
        { s = ";", p = 10 },
        { s = "%?", p = 7 },
        { s = ":", p = 6 },
        { s = "<", p = 5 },
        { s = "%+", p = 4 },
        { s = "%-", p = 4 },
        { s = "%*", p = 3 },
        { s = "/", p = 3 },
        { s = "@", p = 2 },
        { s = "%d+", p = 0 },
        { s = "[%a_][%w_]*", p = 0 },
        { s = "%(", p = 1 },
        { s = "%)", p = 1 },
        { s = ".", p = -1 },
    },

    leftassoc = { false, true, true, true, true, false, true, false, false, true, },

    tokenise = function(str)
        local sp = 1
        local tl = {}
        while sp <= #str do
            for k, o in ipairs(Skim.tokens) do
                local m = str:match("^" .. o.s, sp)
                if m then
                    sp = sp + #m
                    table.insert(tl, { s = m, i = sp, t = k })
                    break
                end
            end
        end
        return tl
    end,

    interpolate = function(ts)
        local k = 1
        table.insert(ts, 1, { s = "(", i = ts[1].i, t = 16 })
        table.insert(ts, { s = ")", i = ts[#ts].i, t = 17 })
        while k < #ts do
            local ta = Skim.tokens[ts[k].t]
            local tb = Skim.tokens[ts[k + 1].t]
            if ta.p < 0 then
                table.remove(ts, k)
                k = k - 2
            elseif (ta.p > 1 or ts[k].s == "(") and (tb.p > 1 or ts[k + 1].s == ")") then
                table.insert(ts, k + 1, { s = "", i = ts[k + 1].i, t = 15 })
            elseif (ta.p == 0 or ts[k].s == ")") and (tb.p == 0 or ts[k + 1].s == "(") then
                table.insert(ts, k + 1, { s = "@", i = ts[k + 1].i, t = 13 })
            end
            k = k + 1
        end
        table.remove(ts, 1)
        table.remove(ts, #ts)
        return ts
    end,

    showts = function(ts)
        local rs = ""
        for i, v in ipairs(ts) do
            rs = rs .. " " .. v.s
        end
        return rs
    end,

    parse = function(ts, si)
        if not si then
            si = 1
        end
        local j = si
        local ei
        while j < #ts do
            if ts[j].s == "(" then
                Skim.parse(ts, j + 1)
                table.remove(ts, j)
                table.remove(ts, j + 1)
            elseif ts[j].s == ")" then
                ei = j - 1
                break
            end
            j = j + 1
        end
        if not ei then
            ei = #ts
        end
        for pl = 2, 15 do
            local j = si
            local k
            while j < ei do
                if Skim.leftassoc[pl] then
                    k = j
                else
                    k = ei - j + si
                end
                assert(ts[k])
                if ts[k].t and Skim.tokens[ts[k].t].p == pl then
                    local nt = { l = ts[k - 1], o = ts[k], r = ts[k + 1] }
                    table.remove(ts, k - 1)
                    table.remove(ts, k - 1)
                    table.remove(ts, k - 1)
                    table.insert(ts, k - 1, nt)
                    j = j - 1
                    ei = ei - 2
                end
                j = j + 1
            end
        end
        return ts[si]
    end,

    showpt = function(pt)
        if pt.o then
            return "(" .. Skim.showpt(pt.l) .. ") " .. pt.o.s .. " (" .. Skim.showpt(pt.r) .. ")"
        elseif pt.s then
            return pt.s
        else
            return Skim.showpt(pt[1])
        end
    end,

    fullparse = function(s)
        return Skim.parse(Skim.interpolate(Skim.tokenise(s)))
    end,
}

return Skim
