"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { LessonCard } from "@/components/lesson-card";
import { fetchAllLessons } from "@/app/actions/memory";
import type { Lesson } from "@/lib/types";

type SortBy = "recent" | "effectiveness" | "frequency" | "domain";

export default function LessonsPage() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [sortBy, setSortBy] = useState<SortBy>("recent");
  const [filterDomain, setFilterDomain] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);

  useEffect(() => {
    fetchAllLessons().then(setLessons);
  }, []);

  const filtered = lessons
    .filter((l) => filterDomain === "all" || l.domain === filterDomain)
    .filter(
      (l) =>
        !search ||
        l.pattern.toLowerCase().includes(search.toLowerCase()) ||
        l.rule.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "effectiveness": {
          const effA =
            a.times_applied > 0 ? a.times_helped / a.times_applied : 0;
          const effB =
            b.times_applied > 0 ? b.times_helped / b.times_applied : 0;
          return effB - effA;
        }
        case "frequency":
          return b.times_applied - a.times_applied;
        case "domain":
          return a.domain.localeCompare(b.domain);
        default:
          return (
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
          );
      }
    });

  const domainCounts = lessons.reduce<Record<string, number>>((acc, l) => {
    acc[l.domain] = (acc[l.domain] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="max-w-6xl mx-auto w-full p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Lessons Explorer
          </h1>
          <p className="text-sm text-muted-foreground">
            {lessons.length} lessons learned across all domains
          </p>
        </div>
        <div className="flex items-center gap-3">
          {Object.entries(domainCounts).map(([domain, count]) => (
            <Badge key={domain} variant="outline" className="text-xs">
              {domain}: {count}
            </Badge>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search lessons..."
          className="flex-1 h-9 rounded-md border border-border/50 bg-card/30 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
        />
        <Select
          value={filterDomain}
          onValueChange={(v) => v && setFilterDomain(v)}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All domains</SelectItem>
            <SelectItem value="medical">Medical</SelectItem>
            <SelectItem value="logic">Logic</SelectItem>
            <SelectItem value="research">Research</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={sortBy}
          onValueChange={(v) => v && setSortBy(v as SortBy)}
        >
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Most Recent</SelectItem>
            <SelectItem value="effectiveness">Effectiveness</SelectItem>
            <SelectItem value="frequency">Most Used</SelectItem>
            <SelectItem value="domain">By Domain</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex gap-6">
        <div className="flex-1">
          <ScrollArea className="h-[calc(100vh-280px)]">
            <div className="space-y-3 pr-2">
              {filtered.length === 0 && (
                <Card className="border-border/50 bg-card/50">
                  <CardContent className="p-8 text-center">
                    <p className="text-sm text-muted-foreground">
                      {lessons.length === 0
                        ? "No lessons learned yet. Go to the Workspace or Training page to start solving problems."
                        : "No lessons match your filters."}
                    </p>
                  </CardContent>
                </Card>
              )}
              {filtered.map((lesson) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  onClick={() => setSelectedLesson(lesson)}
                />
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Detail Panel */}
        {selectedLesson && (
          <Card className="w-96 border-border/50 bg-card/50 shrink-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Badge variant="outline">{selectedLesson.domain}</Badge>
                Lesson #{selectedLesson.id}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                  Error Pattern
                </p>
                <p className="text-sm font-mono">{selectedLesson.pattern}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                  Rule
                </p>
                <p className="text-sm">{selectedLesson.rule}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                  Statistics
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-md border border-border/50 p-2 text-center">
                    <p className="text-lg font-mono font-semibold">
                      {selectedLesson.times_applied}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Times Applied
                    </p>
                  </div>
                  <div className="rounded-md border border-border/50 p-2 text-center">
                    <p className="text-lg font-mono font-semibold">
                      {selectedLesson.times_applied > 0
                        ? Math.round(
                            (selectedLesson.times_helped /
                              selectedLesson.times_applied) *
                              100
                          )
                        : 0}
                      %
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Effectiveness
                    </p>
                  </div>
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
                  Source Problems
                </p>
                <div className="flex flex-wrap gap-1">
                  {selectedLesson.examples.map((id: string) => (
                    <Badge
                      key={id}
                      variant="outline"
                      className="text-[10px] font-mono"
                    >
                      {id}
                    </Badge>
                  ))}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Created: {new Date(selectedLesson.created_at).toLocaleString()}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
