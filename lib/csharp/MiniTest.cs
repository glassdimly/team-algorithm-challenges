// A tiny test harness for the C# challenges. It prints the same compact output
// as the JavaScript and TypeScript runner:
//
//   BuildTree
//     ✓ single root
//     ✗ several roots
//         expected [ "a", "b" ]
//         got      [ "a" ]
//   ○ Depth: not started (3 tests)
//
//   tree-from-rows: 9 of 21 passing · 1 failing · 11 not started
//
// Starter code throws NotImplementedException; those tests count as "not started".
using System.Collections;
using System.Diagnostics;
using System.Text.RegularExpressions;

namespace Challenges.Testing;

public sealed class AssertionFailedException(IReadOnlyList<string> lines) : Exception(string.Join("\n", lines))
{
    public IReadOnlyList<string> Lines { get; } = lines;
}

public static class Assert
{
    public static void Equal<T>(T expected, T actual)
    {
        if (!Same(expected, actual))
            throw new AssertionFailedException([$"expected {Out.Green(Show(expected))}", $"got      {Out.Red(Show(actual))}"]);
    }

    public static void True(bool actual) => Equal(true, actual);
    public static void False(bool actual) => Equal(false, actual);

    /// Passes when the code throws TException (or a subclass of it).
    public static void Throws<TException>(Action code) where TException : Exception
    {
        try
        {
            code();
        }
        catch (TException e) when (e is not NotImplementedException)
        {
            return;
        }
        catch (NotImplementedException)
        {
            throw; // starter code: "not started", not a failure
        }
        catch (Exception e)
        {
            throw new AssertionFailedException([$"expected {typeof(TException).Name}, but it threw {e.GetType().Name}: {e.Message}"]);
        }
        throw new AssertionFailedException([$"expected it to throw {typeof(TException).Name}, but it returned normally"]);
    }

    static bool Same(object? a, object? b)
    {
        if (a is null || b is null) return a is null && b is null;
        if (a is string || b is string) return Equals(a, b);
        if (a is IEnumerable ea && b is IEnumerable eb)
        {
            var la = ea.Cast<object?>().ToList();
            var lb = eb.Cast<object?>().ToList();
            return la.Count == lb.Count && la.Zip(lb).All(p => Same(p.First, p.Second));
        }
        return Equals(a, b);
    }

    public static string Show(object? v)
    {
        var s = v switch
        {
            null => "null",
            string str => $"\"{str}\"",
            bool b => b ? "true" : "false",
            IEnumerable e => "[ " + string.Join(", ", e.Cast<object?>().Take(12).Select(Show)) + (e.Cast<object?>().Count() > 12 ? ", ..." : "") + " ]",
            _ => v.ToString() ?? "",
        };
        return s.Length > 160 ? s[..157] + "..." : s;
    }
}

static class Out
{
    public static readonly bool Color = Environment.GetEnvironmentVariable("MINITEST_COLOR") switch
    {
        "1" => true,
        "0" => false,
        _ => !Console.IsOutputRedirected && Environment.GetEnvironmentVariable("NO_COLOR") is null,
    };
    static string Paint(string code, string s) => Color ? $"\x1b[{code}m{s}\x1b[0m" : s;
    public static string Green(string s) => Paint("32", s);
    public static string Red(string s) => Paint("31", s);
    public static string Yellow(string s) => Paint("33", s);
    public static string Dim(string s) => Paint("2", s);
    public static string Bold(string s) => Paint("1", s);
}

public sealed class TestRunner(string challenge)
{
    enum Status { Pass, Fail, Todo }
    sealed record Result(string Name, Status Status, IReadOnlyList<string> Lines);
    sealed record Case(string Name, Action Body, bool Isolated);

    readonly List<(string Name, List<Case> Cases)> groups = [];

    public void Group(string name, Action define)
    {
        groups.Add((name, []));
        define();
    }

    /// Isolated tests run in their own process, so a stack overflow (which .NET
    /// can't catch) shows up as a failed test instead of killing the whole run.
    public void Test(string name, Action body, bool isolated = false) =>
        groups[^1].Cases.Add(new Case(name, body, isolated));

    /// Runs every test and prints the results. Returns the process exit code.
    public int Run(string[] args)
    {
        // Child-process mode for one isolated test. Anything the code under test
        // printed comes first; the result follows the marker line.
        if (args is ["--only", var only])
        {
            var c = groups.SelectMany(g => g.Cases).First(x => x.Name == only);
            var r = RunOnSmallStack(c);
            Console.WriteLine($"{ResultMarker}{r.Status}");
            foreach (var l in r.Lines) Console.WriteLine(l);
            return 0;
        }

        int pass = 0, fail = 0, todo = 0;
        foreach (var (name, cases) in groups)
        {
            var results = cases.Select(c => c.Isolated ? RunIsolated(c) : RunOnSmallStack(c)).ToList();
            pass += results.Count(r => r.Status == Status.Pass);
            fail += results.Count(r => r.Status == Status.Fail);
            todo += results.Count(r => r.Status == Status.Todo);

            if (results.All(r => r.Status == Status.Todo))
            {
                Console.WriteLine($"{Out.Yellow("○")} {Out.Bold(name)}{Out.Dim($": not started ({results.Count} test{(results.Count == 1 ? "" : "s")})")}");
                continue;
            }
            Console.WriteLine(Out.Bold(name));
            foreach (var r in results)
            {
                Console.WriteLine(r.Status switch
                {
                    Status.Pass => $"  {Out.Green("✓")} {r.Name}",
                    Status.Todo => $"  {Out.Yellow("○")} {r.Name} {Out.Dim("(not started)")}",
                    _ => $"  {Out.Red("✗")} {r.Name}",
                });
                foreach (var l in r.Lines) Console.WriteLine($"      {l}");
            }
        }

        var total = pass + fail + todo;
        var parts = new List<string> { pass == total ? Out.Green($"{pass} of {total} passing") : $"{pass} of {total} passing" };
        if (fail > 0) parts.Add(Out.Red($"{fail} failing"));
        if (todo > 0) parts.Add(Out.Yellow($"{todo} not started"));
        Console.WriteLine($"\n{Out.Bold(challenge)}: {string.Join(Out.Dim(" · "), parts)}\n");
        return pass == total ? 0 : 1;
    }

    const string ResultMarker = "##minitest-result ";

    // 1 MB, the Windows default, so "too deep for recursion" behaves the same on every OS.
    const int StackBytes = 1024 * 1024;

    static Result RunOnSmallStack(Case c)
    {
        Result? result = null;
        var thread = new Thread(() => result = RunCase(c), StackBytes);
        thread.Start();
        thread.Join();
        return result!;
    }

    static Result RunCase(Case c)
    {
        try
        {
            c.Body();
            return new Result(c.Name, Status.Pass, []);
        }
        catch (NotImplementedException)
        {
            return new Result(c.Name, Status.Todo, []);
        }
        catch (AssertionFailedException a)
        {
            return new Result(c.Name, Status.Fail, a.Lines);
        }
        catch (Exception e)
        {
            var lines = new List<string> { $"{e.GetType().Name}: {e.Message}" };
            if (WhereItThrew(e) is { } where) lines.Add(Out.Dim($"at {where}"));
            return new Result(c.Name, Status.Fail, lines);
        }
    }

    static Result RunIsolated(Case c)
    {
        var self = Environment.ProcessPath!;
        var psi = new ProcessStartInfo(self) { RedirectStandardOutput = true, RedirectStandardError = true };
        if (Path.GetFileNameWithoutExtension(self) == "dotnet")
            psi.ArgumentList.Add(Environment.GetCommandLineArgs()[0]); // launched as `dotnet App.dll`
        psi.ArgumentList.Add("--only");
        psi.ArgumentList.Add(c.Name);
        psi.Environment["MINITEST_COLOR"] = Out.Color ? "1" : "0"; // the child's output is redirected, so decide for it

        using var p = Process.Start(psi)!;
        var stdout = p.StandardOutput.ReadToEndAsync();
        var stderr = p.StandardError.ReadToEndAsync();
        p.WaitForExit();
        var lines = stdout.Result.Split('\n').Select(l => l.TrimEnd('\r')).ToList();
        var marker = lines.FindLastIndex(l => l.StartsWith(ResultMarker, StringComparison.Ordinal));

        // Pass on whatever the code printed, so Console.WriteLine debugging still works.
        foreach (var l in lines.Take(marker >= 0 ? marker : lines.Count).Where(l => l.Length > 0))
            Console.WriteLine(Out.Dim("│ ") + l);

        if (marker >= 0 && Enum.TryParse<Status>(lines[marker][ResultMarker.Length..], out var status))
            return new Result(c.Name, status, lines[(marker + 1)..].Where(l => l.Length > 0).ToList());

        var crash = stderr.Result.Contains("Stack overflow", StringComparison.OrdinalIgnoreCase)
            ? "the process crashed with a stack overflow (recursion too deep: use your own stack or queue)"
            : $"the process crashed (exit code {p.ExitCode})";
        var frame = Regex.Match(stderr.Result, @"at .*? in (.+?):line (\d+)");
        var crashLines = new List<string> { crash };
        if (frame.Success) crashLines.Add(Out.Dim($"at {Rel(frame.Groups[1].Value)}:{frame.Groups[2].Value}"));
        return new Result(c.Name, Status.Fail, crashLines);
    }

    // The first stack frame in the code under test (not in the tests or this harness).
    static string? WhereItThrew(Exception e)
    {
        foreach (Match m in Regex.Matches(e.StackTrace ?? "", @" in (.+?):line (\d+)"))
        {
            var file = m.Groups[1].Value;
            if (file.EndsWith("Tests.cs", StringComparison.Ordinal) || file.EndsWith("MiniTest.cs", StringComparison.Ordinal)) continue;
            return $"{Rel(file)}:{m.Groups[2].Value}";
        }
        return null;
    }

    static string Rel(string file)
    {
        var i = file.Replace('\\', '/').LastIndexOf("/challenges/", StringComparison.Ordinal);
        return i >= 0 ? file.Replace('\\', '/')[(i + 1)..] : file;
    }
}
